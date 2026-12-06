import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';

import { THEME, FONT } from '@lib/theme';
import { apiMettreAJourProfil, type MonProfil } from '@lib/api/mobile-api';
import { afficherTelephone, normaliserTelephone } from '@lib/telephone';
import { messageServeur } from '@lib/message-serveur';
import { BARRE_CLAVIER, FeuilleClavier } from '@components/feuille-clavier';
import { ChoixGenre, GrilleAvatars } from '@components/choix-profil';
import { AvatarClient } from '@components/avatar-client';
import Ionicons from '@expo/vector-icons/Ionicons';
import { initialesClient } from '@lib/initiales-client';
import { lireAnneeNaissance, type Genre } from '@lib/avatars';

const NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

/**
 * Les coordonnées du client — demandées avant une commande, OU corrigées
 * depuis le profil. Une seule feuille pour les deux.
 *
 *  · `commande` — « Pour aller plus vite », posée UNE fois avant la première
 *    commande Flaix. Ce n'est pas une étape de plus : la page de commande les
 *    demande de toute façon, à chaque match. Posée ici, la question ne revient
 *    jamais — et ni Apple ni Google ne donnent de numéro de téléphone, donc
 *    pour ces comptes c'était le seul moyen de l'obtenir. « Plus tard » est
 *    toujours offert, et mène à la commande quand même.
 *
 *  · `profil` — « Mes informations », pour corriger un numéro ou un nom mal
 *    saisi. Il n'existait aucun écran pour cela : une faute de frappe au
 *    moment de l'inscription repartait sur chaque commande.
 *
 * Deux feuilles séparées auraient divergé à la première correction — un champ
 * ajouté d'un côté, une règle de saisie de l'autre. Seuls les MOTS changent.
 */
export function DemandeCoordonnees({
  visible,
  profil,
  mode = 'commande',
  onTermine,
}: {
  visible: boolean;
  profil: MonProfil | null;
  mode?: 'commande' | 'profil';
  /** `enregistre` : vrai si le profil a changé — l'appelant doit recharger. */
  onTermine: (enregistre: boolean) => void;
}) {
  const edition = mode === 'profil';
  const [prenom, setPrenom] = useState(profil?.firstName ?? '');
  const [nom, setNom] = useState(profil?.lastName ?? '');
  // LE NUMÉRO SE MONTRE EN NATIONAL, et se stocke en E.164. Pré-remplir le
  // champ avec « +33612345678 » faisait douter le client de son propre numéro,
  // et l'invitait à le réécrire — donc à créer une écriture de plus.
  const [tel, setTel] = useState(afficherTelephone(profil?.phone));
  const [affiche, setAffiche] = useState(profil?.displayName ?? '');
  // Facultatifs, dans « Mes informations » seulement (06/12/2026).
  const [genre, setGenre] = useState<Genre | null>(profil?.genre ?? null);
  const [annee, setAnnee] = useState(profil?.anneeNaissance ? String(profil.anneeNaissance) : '');
  // L'avatar se change ici aussi (Rémi, 06/12/2026 : « je touche ma photo de
  // profil et je change d'avatar ») : la grille s'ouvre sous le rond.
  const [avatarId, setAvatarId] = useState<string | null>(profil?.avatarId ?? null);
  const [grilleOuverte, setGrilleOuverte] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  /**
   * Les champs se REMPLISSENT à l'ouverture, pas à la création.
   *
   * `useState` ne lit sa valeur initiale qu'une fois. La feuille vit dans
   * l'écran et n'est pas démontée entre deux ouvertures : sans cet effet,
   * elle rouvrait sur les valeurs d'avant — ou vide, quand le profil n'était
   * pas encore chargé au premier rendu. On écrivait alors par-dessus ses
   * propres informations sans les voir.
   */
  useEffect(() => {
    if (!visible) return;
    setPrenom(profil?.firstName ?? '');
    setNom(profil?.lastName ?? '');
    setTel(afficherTelephone(profil?.phone));
    setAffiche(profil?.displayName ?? '');
    setGenre(profil?.genre ?? null);
    setAnnee(profil?.anneeNaissance ? String(profil.anneeNaissance) : '');
    setAvatarId(profil?.avatarId ?? null);
    setGrilleOuverte(false);
    setErreur('');
  }, [visible, profil]);

  const enregistrer = async () => {
    /**
     * LE NUMÉRO EST REFUSÉ ICI, dans la langue du client.
     *
     * Un champ VIDE reste permis : c'est ainsi qu'on retire un numéro qu'on ne
     * veut plus voir partir chez un partenaire. Ce qui est refusé, c'est une
     * saisie qui ne peut pas être un numéro — et l'ancienne règle en acceptait
     * beaucoup, la ponctuation seule comprise.
     */
    const saisi = tel.trim();
    const telE164 = normaliserTelephone(saisi);
    if (saisi !== '' && telE164 === null) {
      setErreur('Numéro de téléphone à vérifier — par exemple 06 12 34 56 78.');
      return;
    }

    const anneeLue = lireAnneeNaissance(annee);
    if (edition && anneeLue === undefined) {
      setErreur('Année de naissance à vérifier — par exemple 1994.');
      return;
    }

    setEnvoi(true);
    setErreur('');
    try {
      await apiMettreAJourProfil({
        firstName: prenom.trim(),
        lastName: nom.trim(),
        // E.164. Un champ vide part VIDE, et c'est ce qui efface le numéro —
        // `null` ou l'absence du champ ne toucheraient à rien.
        phone: telE164 ?? '',
        // Le nom affiché n'est modifiable que depuis le profil : avant une
        // commande, il n'a rien à voir avec ce que Flaix demande, et une
        // question de plus à cet instant fait reculer.
        ...(edition ? { displayName: affiche.trim() } : {}),
        // Vide : effacé (`null`), comme le téléphone.
        ...(edition ? { genre, anneeNaissance: anneeLue ?? null } : {}),
        // Vide : retour aux initiales.
        ...(edition ? { avatarId: avatarId ?? '' } : {}),
      });
      onTermine(true);
    } catch (e) {
      // LA PHRASE DU SERVEUR, pas son JSON. `e.message` porte le CORPS BRUT de
      // la réponse : le client lisait `{"message":…,"statusCode":400}`.
      setErreur(messageServeur(e, 'Enregistrement impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onTermine(false)}>
      <View style={styles.fond}>
        {/* La feuille sait vivre avec le clavier (10/11) : le pavé du
            téléphone n'a pas de touche « OK » sur iPhone, et le bouton
            « Enregistrer » restait sous le clavier. */}
        <FeuilleClavier style={styles.feuille} contenuStyle={styles.colonne}>
          <Text style={styles.titre}>
            {edition ? 'Mes informations' : 'Pour commander plus vite'}
          </Text>
          <Text style={styles.sous}>
            {edition
              ? 'Ces informations pré-remplissent tes commandes. Ton adresse e-mail, elle, identifie ton compte et ne se change pas ici.'
              : 'Ces informations sont demandées au moment de payer. Saisies ici une fois, elles seront déjà remplies à chaque commande.'}
          </Text>

          {edition ? (
            <View style={styles.blocAvatar}>
              <Pressable
                onPress={() => setGrilleOuverte((o) => !o)}
                accessibilityRole="button"
                accessibilityLabel="Changer d'avatar"
                style={styles.avatarTouche}
              >
                <AvatarClient
                  avatarId={avatarId}
                  initiales={initialesClient({ firstName: prenom, lastName: nom, displayName: affiche })}
                  taille={72}
                  variante="orange"
                />
                <View style={styles.crayon}>
                  <Ionicons name="pencil" size={12} color="#fff" />
                </View>
              </Pressable>
              <Pressable onPress={() => setGrilleOuverte((o) => !o)} hitSlop={8}>
                <Text style={styles.lienAvatar}>{grilleOuverte ? 'Fermer les avatars' : 'Changer d’avatar'}</Text>
              </Pressable>
              {grilleOuverte ? (
                <View style={styles.grille}>
                  <GrilleAvatars
                    debloques={profil?.avatarsDebloques}
                    exploits={profil?.exploits}
                    valeur={avatarId}
                    onChange={(id) => {
                      setAvatarId(id);
                      setGrilleOuverte(false);
                    }}
                  />
                  {avatarId ? (
                    <Pressable
                      onPress={() => {
                        setAvatarId(null);
                        setGrilleOuverte(false);
                      }}
                      hitSlop={8}
                    >
                      <Text style={styles.lienAvatar}>Revenir à mes initiales</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}

          <Text style={styles.label}>Prénom</Text>
          <TextInput
            value={prenom}
            onChangeText={setPrenom}
            placeholder="Prénom"
            placeholderTextColor={THEME.grey}
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="done"
            inputAccessoryViewID={BARRE_CLAVIER}
            style={[styles.champ, NO_OUTLINE]}
          />

          <Text style={styles.label}>Nom</Text>
          <TextInput
            value={nom}
            onChangeText={setNom}
            placeholder="Nom"
            placeholderTextColor={THEME.grey}
            autoComplete="family-name"
            textContentType="familyName"
            returnKeyType="done"
            inputAccessoryViewID={BARRE_CLAVIER}
            style={[styles.champ, NO_OUTLINE]}
          />

          <Text style={styles.label}>Téléphone</Text>
          <TextInput
            value={tel}
            onChangeText={setTel}
            placeholder="06 12 34 56 78"
            placeholderTextColor={THEME.grey}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            inputAccessoryViewID={BARRE_CLAVIER}
            style={[styles.champ, NO_OUTLINE]}
          />

          {/* Le nom affiché : ce qu'on lit en tête de « Mes commandes ». Il ne
              part pas chez Flaix — d'où sa place ici seulement. */}
          {edition ? (
            <>
              <Text style={styles.label}>Nom affiché</Text>
              <TextInput
                value={affiche}
                onChangeText={setAffiche}
                placeholder="Comment t'appeler dans l'app"
                placeholderTextColor={THEME.grey}
                returnKeyType="done"
                inputAccessoryViewID={BARRE_CLAVIER}
                style={[styles.champ, NO_OUTLINE]}
              />
              <Text style={styles.label}>Genre (facultatif)</Text>
              <ChoixGenre valeur={genre} onChange={setGenre} />
              <Text style={styles.label}>Année de naissance (facultatif)</Text>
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
              <Text style={styles.labelEmail}>Adresse e-mail</Text>
              <Text style={styles.email}>{profil?.email ?? '—'}</Text>
            </>
          ) : null}

          {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

          <Pressable
            style={[styles.principal, envoi && styles.principalOccupe]}
            onPress={() => void enregistrer()}
            disabled={envoi}
          >
            {envoi ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.principalTexte}>
                {edition ? 'Enregistrer' : 'Enregistrer et commander'}
              </Text>
            )}
          </Pressable>

          {/* Toujours une sortie : avant une commande, la page Flaix redemandera
              ce qui manque ; depuis le profil, on renonce simplement. */}
          <Pressable onPress={() => onTermine(false)} disabled={envoi} hitSlop={8}>
            <Text style={styles.plusTard}>{edition ? 'Annuler' : 'Plus tard'}</Text>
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
    maxHeight: '92%',
  },
  colonne: { gap: 6 },
  titre: { color: THEME.ink, fontSize: 20, fontFamily: FONT.bold },
  sous: {
    color: THEME.inkSoft,
    fontSize: 13.5,
    lineHeight: 19,
    fontFamily: FONT.regular,
    marginBottom: 10,
  },
  label: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: FONT.bold, marginTop: 8 },
  blocAvatar: { alignItems: 'center', gap: 8, marginBottom: 4 },
  avatarTouche: { width: 72, height: 72 },
  crayon: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  lienAvatar: { color: THEME.orange, fontSize: 14, fontFamily: FONT.bold, textAlign: 'center' },
  grille: { alignSelf: 'stretch', gap: 12, marginTop: 6 },
  champ: {
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: THEME.ink,
    fontFamily: FONT.regular,
    backgroundColor: '#fff',
  },
  // L'e-mail se MONTRE sans se modifier : le voir rassure (« c'est bien mon
  // compte »), et son absence ferait chercher où le changer.
  labelEmail: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: FONT.bold, marginTop: 14 },
  email: { color: THEME.grey, fontSize: 14.5, fontFamily: FONT.regular, marginTop: 3 },
  erreur: { color: '#b91c1c', fontSize: 13, marginTop: 10, fontFamily: FONT.regular },
  principal: {
    marginTop: 18,
    backgroundColor: THEME.orange,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  principalOccupe: { opacity: 0.7 },
  principalTexte: { color: '#fff', fontSize: 15.5, fontFamily: FONT.bold },
  plusTard: {
    color: THEME.inkSoft,
    fontSize: 14,
    fontFamily: FONT.medium,
    textAlign: 'center',
    marginTop: 14,
  },
});
