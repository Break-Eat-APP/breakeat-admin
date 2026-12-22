import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { ApiError, apiLireBon, formatTime, type Bon, type EtatBon } from '@lib/api/mobile-api';
import { THEME, shadowCard, FONT, HEAD, BLOC } from '@lib/theme';
import { SuiviEtapes, type PhaseSuivi } from '@components/suivi-etapes';
import { APP_STORE_ID, PACKAGE_ANDROID } from '@lib/fiche-store';

/**
 * LA PAGE DU BON ENVOYÉ À UN PROCHE (22/12/2026, 1.7.180).
 *
 * Celui qui va chercher la commande l'ouvre depuis WhatsApp ou Messages, dans
 * son navigateur, SANS compte. Elle répond à une seule question : « j'y vais
 * maintenant ? ». En préparation, prête, déjà récupérée — elle change toute
 * seule. Ni nom, ni e-mail, ni téléphone, ni prix : le serveur ne les envoie pas.
 */
type Props = NativeStackScreenProps<RootStackParamList, 'Bon'>;

/** Relue toutes les 15 s tant qu'il y a quelque chose à attendre. */
const RELECTURE_MS = 15_000;
const VERT = '#16A34A';
const JAUNE = '#FACC15';
const GRIS = '#8A817B';

interface Apparence {
  fond: string;
  texte: string;
  icone: React.ComponentProps<typeof Ionicons>['name'];
  titre: string;
  phrase: (b: Bon) => string;
  phase: PhaseSuivi | null;
}

const APPARENCES: Record<EtatBon, Apparence> = {
  envoyee: {
    fond: JAUNE,
    texte: THEME.ink,
    icone: 'receipt-outline',
    titre: 'Commande envoyée',
    phrase: () => 'La buvette l’a reçue. Pas encore prête : garde cette page ouverte, elle change toute seule.',
    phase: 'received',
  },
  preparation: {
    fond: THEME.orange,
    texte: '#fff',
    icone: 'flame',
    titre: 'En préparation',
    phrase: () => 'Pas encore prête. Garde cette page ouverte : elle passe au vert toute seule.',
    phase: 'preparing',
  },
  prete: {
    fond: VERT,
    texte: '#fff',
    icone: 'checkmark-circle',
    titre: 'Prête !',
    phrase: () => 'Va la chercher au point de retrait et montre le numéro.',
    phase: 'ready',
  },
  remise: {
    fond: GRIS,
    texte: '#fff',
    icone: 'checkmark-done',
    titre: 'Déjà récupérée',
    phrase: (b) =>
      b.remiseLe
        ? `Elle a été remise à ${formatTime(b.remiseLe)}. Rien à faire de plus.`
        : 'Elle a déjà été remise. Rien à faire de plus.',
    phase: null,
  },
  annulee: {
    fond: GRIS,
    texte: '#fff',
    icone: 'close-circle',
    titre: 'Commande annulée',
    phrase: () => 'Cette commande a été annulée : il n’y a rien à aller chercher.',
    phase: null,
  },
};

const estFini = (e: EtatBon) => e === 'remise' || e === 'annulee';

/** Le store de l'appareil qui lit la page. */
function lienStore(): string {
  const ua = (globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent ?? '';
  const android = Platform.OS === 'android' || /android/i.test(ua);
  return android
    ? `https://play.google.com/store/apps/details?id=${PACKAGE_ANDROID}`
    : `https://apps.apple.com/app/id${APP_STORE_ID}`;
}

export function BonScreen({ route, navigation }: Props) {
  const code = route.params?.code ?? '';
  const [bon, setBon] = useState<Bon | null>(null);
  const [ferme, setFerme] = useState(false);
  const [horsLigne, setHorsLigne] = useState(false);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lire = useCallback(async () => {
    try {
      const b = await apiLireBon(code);
      setBon(b);
      setHorsLigne(false);
      return estFini(b.etat) ? 'fini' : 'encore';
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 410)) {
        setFerme(true);
        return 'fini';
      }
      setHorsLigne(true);
      return 'encore';
    }
  }, [code]);

  // Le titre de l'onglet du navigateur (et de l'aperçu du lien) : pas « Bon ».
  useEffect(() => {
    navigation.setOptions({ title: bon ? `Commande n° ${bon.numero} · BreakEat` : 'Ta commande · BreakEat' });
  }, [navigation, bon]);

  useEffect(() => {
    let actif = true;
    const tour = async () => {
      const suite = await lire();
      if (actif && suite === 'encore') minuteur.current = setTimeout(() => void tour(), RELECTURE_MS);
    };
    void tour();
    return () => {
      actif = false;
      if (minuteur.current) clearTimeout(minuteur.current);
    };
  }, [lire]);

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.colonne}>
          <View style={styles.entete}>
            {/* Le B transparent, teint en orange : pas de carré blanc sur le fond crème. */}
            <Image source={require('../../assets/logo-mark.png')} style={styles.logo} />
            <Text style={styles.marque}>BreakEat</Text>
            {bon && !estFini(bon.etat) && !ferme ? (
              <View style={styles.enDirect}>
                <View style={styles.point} />
                <Text style={styles.enDirectTexte}>en direct</Text>
              </View>
            ) : null}
          </View>

          {ferme ? (
            <LienFerme />
          ) : !bon ? (
            <View style={styles.attente}>
              {horsLigne ? (
                <Text style={styles.attenteTexte}>Connexion impossible. Nouvel essai dans quelques secondes…</Text>
              ) : (
                <ActivityIndicator color={THEME.orange} />
              )}
            </View>
          ) : (
            <PageDuBon bon={bon} horsLigne={horsLigne} />
          )}

          <Pub />
          {ferme ? null : (
            <Text style={styles.pied}>
              {bon && estFini(bon.etat)
                ? 'Cette page ne montre ni nom, ni e-mail, ni prix.'
                : 'Cette page se met à jour toute seule. Elle ne montre ni nom, ni e-mail, ni prix.'}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PageDuBon({ bon, horsLigne }: { bon: Bon; horsLigne: boolean }) {
  const a = APPARENCES[bon.etat];
  const fini = estFini(bon.etat);
  const ligneRetrait =
    bon.etat === 'remise' && bon.remiseLe
      ? { prefixe: 'Remise à', heure: formatTime(bon.remiseLe) }
      : bon.retraitAnnonce
        ? { prefixe: 'Retrait annoncé vers', heure: formatTime(bon.retraitAnnonce) }
        : null;

  return (
    <>
      <View
        style={[styles.etat, shadowCard, { backgroundColor: a.fond }]}
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
      >
        <Ionicons name={a.icone} size={30} color={a.texte} />
        <View style={styles.etatTextes}>
          <Text style={[styles.etatTitre, { color: a.texte }]}>{a.titre}</Text>
          <Text style={[styles.etatPhrase, { color: a.texte }]}>{a.phrase(bon)}</Text>
        </View>
      </View>
      {horsLigne ? <Text style={styles.horsLigne}>Connexion perdue : l’état peut avoir changé.</Text> : null}

      <View style={[styles.ticket, shadowCard]}>
        <View style={[styles.corps, fini && styles.eteint]}>
          {bon.lieu ? <Text style={styles.lieu}>{bon.lieu}</Text> : null}
          <Text style={styles.buvette} numberOfLines={2}>
            {bon.pointDeRetrait ?? 'Ta commande'}
          </Text>
          {ligneRetrait ? (
            <Text style={styles.retrait}>
              {ligneRetrait.prefixe} <Text style={styles.retraitHeure}>{ligneRetrait.heure}</Text>
            </Text>
          ) : null}
          {a.phase ? <SuiviEtapes phase={a.phase} /> : null}
        </View>
        <View style={[styles.talon, { backgroundColor: fini ? '#D9D2CB' : a.fond }]}>
          <Text style={[styles.talonPetit, { color: fini ? THEME.inkSoft : a.texte }]}>AU COMPTOIR</Text>
          <Text
            style={[styles.talonNumero, { color: fini ? THEME.inkSoft : a.texte }, bon.numero.length > 4 && styles.talonNumeroLong]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {bon.numero}
          </Text>
          <Text style={[styles.talonConsigne, { color: fini ? THEME.inkSoft : a.texte }]}>
            {bon.etat === 'remise' ? 'Récupérée' : bon.etat === 'annulee' ? 'Annulée' : 'Montre ce numéro'}
          </Text>
        </View>
      </View>

      {bon.pointDeRetrait || bon.lieu ? (
        <View style={[styles.bloc, shadowCard]}>
          <Text style={styles.blocTitre}>OÙ LA RÉCUPÉRER</Text>
          <View style={styles.ligneInfo}>
            <Ionicons name="location-outline" size={20} color={THEME.orangeDark} />
            <View style={styles.ligneInfoTextes}>
              <Text style={styles.ligneInfoTitre}>{bon.pointDeRetrait ?? bon.lieu}</Text>
              {bon.pointDeRetrait && bon.lieu ? <Text style={styles.ligneInfoSous}>{bon.lieu}</Text> : null}
            </View>
          </View>
        </View>
      ) : null}

      {bon.articles.length > 0 ? (
        <View style={[styles.bloc, shadowCard]}>
          <Text style={styles.blocTitre}>DANS LE SAC</Text>
          {bon.articles.map((art, i) => (
            <View key={`${art.nom}-${i}`} style={styles.article}>
              <Text style={styles.articleQte}>{art.quantite} ×</Text>
              <Text style={styles.articleNom}>{art.nom}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

function LienFerme() {
  return (
    <View style={[styles.ferme, shadowCard]}>
      <Ionicons name="time-outline" size={34} color={THEME.inkSoft} />
      <Text style={styles.fermeTitre}>Ce lien n’est plus valable</Text>
      <Text style={styles.fermeTexte}>
        La commande a été récupérée, ou elle date de plus de 12 heures. Demande un nouveau lien à la personne qui a commandé.
      </Text>
    </View>
  );
}

function Pub() {
  return (
    <Pressable
      onPress={() => void Linking.openURL(lienStore()).catch(() => undefined)}
      accessibilityRole="link"
      style={({ pressed }) => [styles.pub, pressed && { opacity: 0.85 }]}
    >
      <Image source={require('../../assets/icone-app.png')} style={styles.pubIcone} />
      <View style={styles.pubTextes}>
        <Text style={styles.pubTitre}>Toi aussi, commande sans faire la queue</Text>
        <Text style={styles.pubLien}>Télécharger BreakEat</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={THEME.orangeDark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FAF6F2' },
  contenu: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 28 },
  colonne: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 14 },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 30, height: 30, tintColor: THEME.orange },
  marque: { flex: 1, fontFamily: HEAD.extrabold, fontSize: 19, color: THEME.ink },
  enDirect: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fff',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 99,
  },
  point: { width: 7, height: 7, borderRadius: 4, backgroundColor: THEME.orange },
  enDirectTexte: { fontFamily: HEAD.bold, fontSize: 11.5, color: THEME.orange },

  attente: { paddingVertical: 60, alignItems: 'center' },
  attenteTexte: { fontFamily: FONT.medium, fontSize: 15, color: THEME.inkSoft, textAlign: 'center' },
  horsLigne: { fontFamily: FONT.medium, fontSize: 13, color: THEME.orangeDark, textAlign: 'center' },

  etat: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderRadius: 20, padding: 16 },
  etatTextes: { flex: 1 },
  etatTitre: { fontFamily: HEAD.extrabold, fontSize: 25, lineHeight: 29 },
  etatPhrase: { fontFamily: FONT.medium, fontSize: 14.5, lineHeight: 20, marginTop: 4 },

  ticket: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 22, overflow: 'hidden' },
  corps: { flex: 1, padding: 15, gap: 3 },
  eteint: { opacity: 0.6 },
  lieu: { fontFamily: FONT.medium, fontSize: 13, color: THEME.inkSoft },
  buvette: { fontFamily: HEAD.extrabold, fontSize: 21, color: THEME.ink },
  retrait: { fontFamily: FONT.regular, fontSize: 13.5, color: THEME.inkSoft, marginBottom: 4 },
  retraitHeure: { fontFamily: BLOC.semibold, fontSize: 15, color: THEME.ink },
  talon: { width: 116, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 2 },
  talonPetit: { fontFamily: HEAD.bold, fontSize: 10.5, letterSpacing: 1.3 },
  talonNumero: { fontFamily: BLOC.bold, fontSize: 44, lineHeight: 48, fontVariant: ['tabular-nums'] },
  talonNumeroLong: { fontSize: 30, lineHeight: 36 },
  talonConsigne: { fontFamily: HEAD.bold, fontSize: 12, textAlign: 'center' },

  bloc: { backgroundColor: '#fff', borderRadius: 18, paddingVertical: 13, paddingHorizontal: 15 },
  blocTitre: { fontFamily: HEAD.bold, fontSize: 11.5, letterSpacing: 1.2, color: THEME.inkSoft, marginBottom: 8 },
  ligneInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ligneInfoTextes: { flex: 1 },
  ligneInfoTitre: { fontFamily: HEAD.extrabold, fontSize: 16.5, color: THEME.ink },
  ligneInfoSous: { fontFamily: FONT.regular, fontSize: 13.5, color: THEME.inkSoft },
  article: { flexDirection: 'row', gap: 8, paddingVertical: 3 },
  articleQte: { fontFamily: FONT.bold, fontSize: 15.5, color: THEME.orangeDark, minWidth: 32 },
  articleNom: { flex: 1, fontFamily: FONT.regular, fontSize: 15.5, color: THEME.ink },

  ferme: { backgroundColor: '#fff', borderRadius: 20, padding: 22, alignItems: 'center', gap: 8 },
  fermeTitre: { fontFamily: HEAD.extrabold, fontSize: 20, color: THEME.ink, textAlign: 'center' },
  fermeTexte: { fontFamily: FONT.regular, fontSize: 14.5, lineHeight: 21, color: THEME.inkSoft, textAlign: 'center' },

  pub: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFF1E8',
    borderWidth: 1,
    borderColor: '#FFD3BD',
    borderRadius: 16,
    padding: 12,
    marginTop: 4,
  },
  pubIcone: { width: 40, height: 40, borderRadius: 10 },
  pubTextes: { flex: 1 },
  pubTitre: { fontFamily: HEAD.extrabold, fontSize: 14, color: THEME.ink },
  pubLien: { fontFamily: FONT.semibold, fontSize: 13, color: THEME.orangeDark, marginTop: 1 },
  pied: { fontFamily: FONT.regular, fontSize: 12, color: THEME.grey, textAlign: 'center' },
});
