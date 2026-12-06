import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';
import { THEME, FONT } from '@lib/theme';
import { apiMettreAJourProfil, type MonProfil } from '@lib/api/mobile-api';
import { lireAnneeNaissance, type Genre } from '@lib/avatars';
import { messageServeur } from '@lib/message-serveur';
import { BARRE_CLAVIER, FeuilleClavier } from '@components/feuille-clavier';
import { ChoixGenre, GrilleAvatars } from '@components/choix-profil';

const NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

/**
 * LA FEUILLE DE BIENVENUE (06/12/2026, demande de Rémi).
 *
 * À la première connexion — et une fois pour les comptes déjà ouverts — le
 * client choisit un avatar et peut donner son genre et son année de naissance.
 * TOUT est facultatif : « Plus tard » ferme la feuille pour de bon (le serveur
 * note `profilCompleteLe`), et chaque réponse se change dans « Mes
 * informations ». L'année seulement, pas la date : l'âge suffit.
 */
export function BienvenueProfil({
  visible,
  profil,
  onTermine,
}: {
  visible: boolean;
  profil: MonProfil | null;
  /** Le profil enregistré, ou `null` si l'envoi n'a pas abouti (la feuille reviendra). */
  onTermine: (profil: MonProfil | null) => void;
}) {
  const [avatar, setAvatar] = useState<string | null>(profil?.avatarId ?? null);
  const [genre, setGenre] = useState<Genre | null>(profil?.genre ?? null);
  const [annee, setAnnee] = useState(profil?.anneeNaissance ? String(profil.anneeNaissance) : '');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    if (!visible) return;
    setAvatar(profil?.avatarId ?? null);
    setGenre(profil?.genre ?? null);
    setAnnee(profil?.anneeNaissance ? String(profil.anneeNaissance) : '');
    setErreur('');
  }, [visible, profil]);

  const envoyer = async (repondre: boolean) => {
    const anneeLue = lireAnneeNaissance(annee);
    if (repondre && anneeLue === undefined) {
      setErreur('Année de naissance à vérifier — par exemple 1994.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      const maj = await apiMettreAJourProfil(
        repondre
          ? {
              ...(avatar ? { avatarId: avatar } : {}),
              ...(genre ? { genre } : {}),
              ...(anneeLue ? { anneeNaissance: anneeLue } : {}),
              profilComplete: true,
            }
          : { profilComplete: true },
      );
      onTermine(maj);
    } catch (e) {
      // « Plus tard » sans réseau : la feuille se ferme quand même, et
      // reviendra au prochain lancement. Une réponse, elle, attend un nouvel essai.
      if (!repondre) onTermine(null);
      else setErreur(messageServeur(e, 'Enregistrement impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => void envoyer(false)}>
      <View style={styles.fond}>
        <FeuilleClavier style={styles.feuille} contenuStyle={styles.colonne}>
          <Text style={styles.titre}>Bienvenue sur BreakEat !</Text>
          <Text style={styles.sous}>Choisis ton avatar et dis-nous-en un peu plus sur toi. Tout est facultatif.</Text>

          <Text style={styles.label}>Ton avatar</Text>
          <GrilleAvatars
            valeur={avatar}
            onChange={setAvatar}
            debloques={profil?.avatarsDebloques}
            exploits={profil?.exploits}
          />

          <Text style={styles.label}>Tu es</Text>
          <ChoixGenre valeur={genre} onChange={setGenre} />

          <Text style={styles.label}>Ton année de naissance</Text>
          <TextInput
            value={annee}
            onChangeText={(t) => setAnnee(t.replace(/\D/g, '').slice(0, 4))}
            placeholder="1994"
            placeholderTextColor={THEME.grey}
            keyboardType="number-pad"
            maxLength={4}
            inputAccessoryViewID={BARRE_CLAVIER}
            style={[styles.champ, NO_OUTLINE]}
          />

          <Text style={styles.note}>
            Ton genre et ton âge restent dans BreakEat : ils servent à des statistiques d’ensemble, jamais à
            t’identifier auprès d’un club. Tu peux les changer ou les effacer dans « Mes informations ».
          </Text>

          {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

          <Pressable style={[styles.principal, envoi && styles.occupe]} onPress={() => void envoyer(true)} disabled={envoi}>
            {envoi ? <ActivityIndicator color="#fff" /> : <Text style={styles.principalTexte}>C’est parti</Text>}
          </Pressable>
          <Pressable onPress={() => void envoyer(false)} disabled={envoi} hitSlop={8}>
            <Text style={styles.plusTard}>Plus tard</Text>
          </Pressable>
        </FeuilleClavier>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: 'rgba(28, 25, 23, 0.45)', justifyContent: 'flex-end' },
  feuille: {
    backgroundColor: THEME.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 24,
    paddingBottom: 34,
    maxHeight: '94%',
  },
  colonne: { gap: 8 },
  titre: { color: THEME.ink, fontSize: 22, fontFamily: FONT.bold },
  sous: { color: THEME.inkSoft, fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, marginBottom: 4 },
  label: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: FONT.bold, marginTop: 10, marginBottom: 2 },
  champ: {
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: THEME.ink,
    fontFamily: FONT.regular,
    backgroundColor: '#fff',
    width: 120,
  },
  note: { color: THEME.grey, fontSize: 12, lineHeight: 17, fontFamily: FONT.regular, marginTop: 6 },
  erreur: { color: '#b91c1c', fontSize: 13, fontFamily: FONT.regular },
  principal: { marginTop: 10, backgroundColor: THEME.orange, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  occupe: { opacity: 0.7 },
  principalTexte: { color: '#fff', fontSize: 15.5, fontFamily: FONT.bold },
  plusTard: { color: THEME.inkSoft, fontSize: 14, fontFamily: FONT.medium, textAlign: 'center', marginTop: 12 },
});
