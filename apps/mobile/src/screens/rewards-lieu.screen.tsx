import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { Eclair } from '@components/eclair';
import { Blason } from '@components/blason';
import { CarteVolt } from '@components/carte-volt';
import { CarteJoueur } from '@components/volt-club/carte-joueur';
import { FondCollection } from '@components/volt-club/fond-collection';
import { DefiVolt } from '@components/volt-club/defi-volt';
import {
  apiMaCarteVolt,
  apiRewardsDuLieu,
  apiUtiliserRecompense,
  apiVoltClub,
  type PalierRewardsLieu,
  type RewardsDuLieu,
  type VoltClub,
} from '@lib/api/mobile-api';
import { avancementFrise, eclairsSignes, formaterEclairs, iconeProduit, libelleMouvement, tempsRestant } from '@lib/rewards';
import { compteAlbum, libelleAlbum, noterNouvelles, restaurerNouvelles } from '@lib/volt-club';
import { confirmAction, showAlert } from '@lib/alert';
import { messageServeur } from '@lib/message-serveur';
import { useAuthStore } from '@store/auth.store';
import { THEME, HEAD, shadowCard } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'RewardsLieu'>;

/** Une icône qui « flotte » : pas de fond rond, une ombre portée douce (Rémi, 06/12/2026). */
const FLOTTE = {
  textShadowColor: 'rgba(0,0,0,0.22)',
  textShadowOffset: { width: 0, height: 3 },
  textShadowRadius: 8,
} as const;

/**
 * LES REWARDS D'UN LIEU (05/12/2026, ADR-0021 ; étape 2 le 06/12, point 4 bis).
 *
 * Inspiré de la structure de Kingdom (Burger King) : le solde en grand, la
 * FRISE des paliers (éclairs franchis, cadenas pour les suivants, « plus que
 * 240 Éclairs »), puis chaque palier et ses produits au choix, en cartes de
 * couleur. Icônes sans fond rond, qui flottent.
 *
 * « Utiliser » met de côté les Éclairs du palier 15 minutes et ouvre le QR
 * code ; seule l'opératrice les débite, en touchant « Remettre ».
 *
 * VOLT (06/12/2026, Rémi) : le programme s'appelle VOLT ; la CARTE VOLT (QR +
 * code à 9 caractères) est en tête, elle identifie le client au comptoir et
 * ne dépense rien (16/12/2026, ADR-0030 : le téléphone du comptoir qui la
 * SCANNE décompte, son QR tourne toutes les 30 s) ; l'éclair 3D de « Mes commandes » remplace les icônes ;
 * le blason de chaque palier est sur son cran de la frise (« Mes blasons »
 * retiré le 15/12/2026), gagné pour toujours.
 *
 * 15/12/2026 (Rémi, « ça évite d'avoir de double ») : un seul gros bloc
 * orange en tête, la carte VOLT. Le solde et la frise sont posés sur la page,
 * sans bloc ; le bloc orange ne reste que pour inviter à se connecter. Les
 * défis du club ont leur propre section, « Les défis », sous les cartes de
 * collection.
 *
 * 16/12/2026 (Rémi, « tout réuni sur une même page, c'est pas terrible ») :
 * trois onglets fixes en haut. « Ma carte » : la carte VOLT, les Éclairs et
 * la frise, les récompenses juste dessous, puis l'historique. « Collection » :
 * l'album VOLT CLUB. « Défis » : les défis du club, autant qu'il en lance.
 */
export function RewardsLieuScreen({ route, navigation }: Props) {
  const { venueId, venueName } = route.params;
  const espaceBas = useBottomBarSpace();
  const connecte = useAuthStore((s) => !!s.token);
  const [donnees, setDonnees] = useState<RewardsDuLieu | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [carte, setCarte] = useState<{ qr: string; codeAffiche: string; qrChangeLe: string | null } | null>(null);
  const [club, setClub] = useState<VoltClub | null>(null);
  const [aReveler, setAReveler] = useState(0);
  const [onglet, setOnglet] = useState<Onglet>('carte');

  const charger = useCallback(async () => {
    try {
      setDonnees(await apiRewardsDuLieu(venueId));
      setErreur(false);
      // La carte VOLT : son absence ne bloque pas l'écran (lue à part, sans alerte).
      if (useAuthStore.getState().token) {
        apiMaCarteVolt()
          .then((c) => setCarte({ qr: c.qr, codeAffiche: c.codeAffiche, qrChangeLe: c.qrChangeLe ?? null }))
          .catch((e: unknown) => console.warn('Carte VOLT illisible:', e));
        // VOLT CLUB (08/12) : l'entrée ne se montre que si le club a des
        // cartes. Cette lecture peut donner des cartes : elles sont notées
        // pour que l'écran VOLT CLUB les révèle quand même (`noterNouvelles`).
        Promise.all([apiVoltClub(venueId), restaurerNouvelles(venueId)])
          .then(([c]) => {
            setClub(c);
            setAReveler(noterNouvelles(venueId, c.cartes).length);
          })
          .catch((e: unknown) => console.warn('VOLT CLUB illisible:', e));
      } else {
        setCarte(null);
        setClub(null);
      }
    } catch (e: unknown) {
      console.warn('Rewards du lieu illisibles:', e);
      setErreur(true);
    } finally {
      setChargement(false);
    }
  }, [venueId]);

  // Relu à chaque retour sur l'écran : une commande a pu être remise, une récompense remise.
  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger, connecte]),
  );

  // LE QR DE LA CARTE TOURNE (16/12/2026, ADR-0030) : il est redemandé quand
  // il change (toutes les 30 s), tant que l'écran est ouvert. Le solde est
  // relu en même temps : le téléphone du comptoir a pu décompter.
  const qrChangeLe = carte?.qrChangeLe ?? null;
  useFocusEffect(
    useCallback(() => {
      if (!qrChangeLe) return undefined;
      const attente = Math.max(1000, new Date(qrChangeLe).getTime() - Date.now() + 300);
      const t = setTimeout(() => {
        apiMaCarteVolt()
          .then((c) => setCarte({ qr: c.qr, codeAffiche: c.codeAffiche, qrChangeLe: c.qrChangeLe ?? null }))
          .catch((e: unknown) => console.warn('Carte VOLT illisible:', e));
        apiRewardsDuLieu(venueId)
          .then(setDonnees)
          .catch(() => undefined);
      }, attente);
      return () => clearTimeout(t);
    }, [qrChangeLe, venueId]),
  );

  useEffect(() => {
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const programme = donnees?.programme;
  const titre = 'Mon VOLT';
  const paliers = donnees?.paliers ?? [];
  const solde = donnees?.eclairs ?? null;
  const disponible = donnees?.disponible ?? solde ?? 0;
  // Une dette (remise défaite dans Flaix après une dépense) se rattrape avant tout palier.
  const aRattraper = donnees?.aRattraper ?? 0;
  const enCours =
    donnees?.enCours && donnees.enCours.etat === 'ACTIVE' && new Date(donnees.enCours.expireLe).getTime() > maintenant
      ? donnees.enCours
      : null;
  const prochain = donnees?.prochain ?? null;
  const blasons = donnees?.blasons ?? [];

  const ouvrirRecompense = (id: string) => navigation.navigate('Recompense', { recompenseId: id, venueName });

  const utiliser = (palier: PalierRewardsLieu, produit: PalierRewardsLieu['produits'][number]) => {
    if (!connecte) {
      navigation.navigate('Login', undefined);
      return;
    }
    if (enCours) {
      ouvrirRecompense(enCours.id);
      return;
    }
    confirmAction(
      `${produit.nom} pour ${formaterEclairs(palier.eclairs)} Éclairs ?`,
      'Tes Éclairs sont mis de côté 15 minutes : montre le QR code à la buvette. Ils ne sont dépensés que quand on te remet ton produit.',
      () => {
        setEnvoi(produit.id);
        void apiUtiliserRecompense(venueId, produit.id)
          .then((r) => {
            ouvrirRecompense(r.id);
            void charger();
          })
          .catch((e: unknown) => {
            showAlert('Pas possible pour le moment', messageServeur(e, 'Réessaie dans un instant.'));
            void charger();
          })
          .finally(() => setEnvoi(null));
      },
      { confirmLabel: 'Utiliser', cancelLabel: 'Pas maintenant' },
    );
  };

  return (
    <View style={styles.root}>
      <PageHeader title={titre} />
      {chargement ? (
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={THEME.orange} />
        </View>
      ) : erreur || !programme ? (
        <View style={styles.centre}>
          <Ionicons name="cloud-offline-outline" size={30} color={THEME.grey} />
          <Text style={styles.vide}>Impossible de lire tes Éclairs pour le moment.</Text>
          <Pressable style={styles.bouton} onPress={() => void charger()} accessibilityRole="button">
            <Text style={styles.boutonTexte}>Réessayer</Text>
          </Pressable>
        </View>
      ) : !programme.ouvert ? (
        <View style={styles.centre}>
          <Eclair taille={44} teinte="gris" />
          <Text style={styles.vide}>
            {venueName ? `${venueName} n’a pas encore ouvert son programme VOLT.` : 'Ce lieu n’a pas encore ouvert son programme VOLT.'}
          </Text>
        </View>
      ) : (
        <>
          {/* LES ONGLETS (Rémi, 16/12/2026 : « que ce soit catégorisé et qu'on
              n'ait pas à scroller jusqu'en bas pour voir les récompenses ») :
              fixes sous l'en-tête. Seulement pour un client connecté : sans
              compte, il n'y a ni collection ni défis à montrer. */}
          {connecte ? <Onglets actif={onglet} onChange={setOnglet} aReveler={aReveler} defis={club?.defis.length ?? 0} /> : null}
          <ScrollView
            key={onglet}
            contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas + 16 }]}
            refreshControl={<RefreshControl refreshing={false} onRefresh={() => void charger()} tintColor={THEME.orange} />}
          >
            {!connecte || onglet === 'carte' ? (
              <>
                {/* La carte VOLT, en tête (Rémi, 06/12/2026) */}
                {connecte && carte ? (
                  <View style={styles.section}>
                    <View style={styles.sectionLigne}>
                      <Text style={styles.sectionTitre}>Ma carte</Text>
                      <Pressable onPress={() => navigation.navigate('InfosVolt')} accessibilityRole="link" hitSlop={8}>
                        <Text style={styles.lien}>Plus d’infos ›</Text>
                      </Pressable>
                    </View>
                    <CarteVolt qr={carte.qr} codeAffiche={carte.codeAffiche} />
                    <Text style={styles.carteAide}>Montre ta carte au comptoir et dis ce que tu veux : l’équipe la scanne et décompte tes Éclairs.</Text>
                  </View>
                ) : null}

                {/* Le solde et la frise : posés sur la page, sans bloc orange (15/12/2026) */}
                <View style={connecte && solde !== null ? styles.solde : [styles.hero, shadowCard]}>
                  {connecte && solde !== null ? (
                    <>
                      <View style={styles.heroLigne}>
                        <Eclair taille={42} teinte="jaune" />
                        <Text style={styles.soldeTotal} accessibilityLabel={`${disponible} Éclairs disponibles`}>
                          {formaterEclairs(disponible)}
                        </Text>
                      </View>
                      <Text style={styles.soldeUnite}>Éclairs disponibles</Text>
                      {(donnees?.misDeCote ?? 0) > 0 ? (
                        <Text style={styles.soldeSous}>+ {formaterEclairs(donnees?.misDeCote ?? 0)} mis de côté pour ta récompense</Text>
                      ) : (
                        <Text style={styles.soldeSous}>
                          {venueName ? `${venueName} · ` : ''}saison {donnees?.saison}
                        </Text>
                      )}
                      {aRattraper > 0 ? (
                        <Text style={styles.soldeRattraper}>
                          Une commande a été annulée dans Flaix après que tu as utilisé ses Éclairs : tes{' '}
                          {formaterEclairs(aRattraper)} prochains Éclairs la compensent.
                        </Text>
                      ) : null}
                      {paliers.length > 0 ? <Frise paliers={paliers} disponible={disponible} blasons={blasons} /> : null}
                      {prochain ? (
                        <Text style={styles.soldeProchain}>
                          Plus que {formaterEclairs(prochain.manque)} Éclairs pour « {prochain.nom} »
                        </Text>
                      ) : paliers.length > 0 ? (
                        <Text style={styles.soldeProchain}>Tous les paliers sont à ta portée !</Text>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <Eclair taille={46} teinte="jaune" />
                      <Text style={styles.heroInvite}>Connecte-toi pour gagner des Éclairs et les dépenser ici</Text>
                      <Pressable
                        style={styles.boutonBlanc}
                        onPress={() => navigation.navigate('Login', undefined)}
                        accessibilityRole="button"
                      >
                        <Text style={styles.boutonBlancTexte}>Me connecter</Text>
                      </Pressable>
                    </>
                  )}
                </View>

                {/* La récompense en cours */}
                {enCours ? (
                  <Pressable style={[styles.enCours, shadowCard]} onPress={() => ouvrirRecompense(enCours.id)} accessibilityRole="button">
                    <Ionicons name="qr-code" size={30} color={THEME.orange} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.enCoursTitre}>{enCours.produitNom} t’attend</Text>
                      <Text style={styles.enCoursSous}>
                        Montre le QR code à la buvette · encore {tempsRestant(enCours.expireLe, maintenant)}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={THEME.grey} />
                  </Pressable>
                ) : null}

                {/* Les paliers */}
                {paliers.length > 0 ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitre}>Tes récompenses</Text>
                    {paliers.map((p) => {
                      const atteint = connecte && disponible >= p.eclairs;
                      const couleur = p.couleur ?? THEME.orange;
                      return (
                        <View key={p.id} style={styles.palier}>
                          <View style={styles.palierTete}>
                            {atteint ? <Eclair taille={20} teinte="jaune" /> : <Ionicons name="lock-closed" size={18} color={THEME.grey} />}
                            <Text style={styles.palierSeuil}>{formaterEclairs(p.eclairs)}</Text>
                            <Text style={styles.palierNom} numberOfLines={1}>
                              {p.nom}
                            </Text>
                            {!atteint && connecte ? (
                              <Text style={styles.palierManque}>encore {formaterEclairs(p.eclairs - disponible + aRattraper)}</Text>
                            ) : null}
                          </View>
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.produits}>
                            {p.produits.map((pr) => (
                              <View
                                key={pr.id}
                                style={[styles.produit, { backgroundColor: couleur }, !atteint && styles.produitVerrouille]}
                              >
                                <View style={styles.produitVisuel}>
                                  {pr.imageUrl ? (
                                    <Image source={{ uri: pr.imageUrl }} style={styles.produitImage} resizeMode="contain" />
                                  ) : (
                                    <Ionicons name={iconeProduit(pr.nom)} size={52} color="#fff" style={FLOTTE} />
                                  )}
                                </View>
                                <Text style={styles.produitNom} numberOfLines={2}>
                                  {pr.nom}
                                </Text>
                                <Pressable
                                  style={[styles.utiliser, !atteint && styles.utiliserInactif]}
                                  disabled={(!atteint && connecte) || envoi !== null}
                                  onPress={() => utiliser(p, pr)}
                                  accessibilityRole="button"
                                  accessibilityLabel={`Utiliser ${p.eclairs} Éclairs pour ${pr.nom}`}
                                >
                                  {envoi === pr.id ? (
                                    <ActivityIndicator size="small" color={couleur} />
                                  ) : (
                                    <Text style={[styles.utiliserTexte, { color: atteint ? couleur : THEME.grey }]}>
                                      {!connecte ? 'Me connecter' : !atteint ? 'Verrouillé' : enCours ? '1 à la fois' : 'Utiliser'}
                                    </Text>
                                  )}
                                </Pressable>
                              </View>
                            ))}
                          </ScrollView>
                        </View>
                      );
                    })}
                  </View>
                ) : null}

                {/* « MES BLASONS » RETIRÉ (Rémi, 15/12/2026 : « à quoi servent-ils si on
              ne peut pas les utiliser ? ») : chaque blason est désormais sur
              SON cran de la frise, en haut — gagné en couleur, à gagner en
              pointillés. Une seule place, là où l'on voit sa progression. */}

                {/* « Comment ça marche » : retiré de cet écran le 07/12/2026 (Rémi) ; les
              règles sont dans « VOLT, comment ça marche », ouvert par « Plus
              d'infos › » et depuis le profil. */}

                {connecte && donnees && donnees.mouvements.length > 0 ? (
                  <View style={styles.carte}>
                    <Text style={styles.carteTitre}>Ton historique</Text>
                    {donnees.mouvements.map((m) => (
                      <View key={m.id} style={styles.mouvement}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.mouvementLibelle}>{libelleMouvement(m)}</Text>
                          <Text style={styles.mouvementDate}>
                            {new Date(m.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                          </Text>
                        </View>
                        <Text style={[styles.mouvementEclairs, m.eclairs < 0 && styles.mouvementNegatif]}>{eclairsSignes(m.eclairs)}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </>
            ) : null}

            {/* MES CARTES DE COLLECTION (VOLT CLUB, 08/12/2026), onglet à part
              depuis le 16/12/2026. Le club n'a pas encore de cartes : on le
              dit, au lieu de ne rien montrer. */}
            {connecte && onglet === 'collection' ? (
              !club ? (
                <ActivityIndicator color={THEME.orange} style={styles.attente} />
              ) : (
                <View style={styles.section}>
                  <Text style={styles.sectionTitre}>Mes cartes de collection</Text>
                  {club.cartes.length > 0 ? (
                    <>
                      <EntreeVoltClub
                        club={club}
                        aReveler={aReveler}
                        onPress={() => navigation.navigate('VoltClub', { venueId, venueName })}
                      />
                      <Text style={styles.carteAide}>
                        Touche l’album pour voir toutes tes cartes, découvrir les nouvelles et les revendre au club.
                      </Text>
                    </>
                  ) : (
                    <View style={[styles.clubVide, shadowCard]}>
                      <Ionicons name="albums-outline" size={26} color={THEME.inkSoft} />
                      <Text style={styles.clubVideTexte}>
                        {venueName
                          ? `${venueName} n’a pas encore créé ses cartes de joueurs.`
                          : 'Ce club n’a pas encore créé ses cartes de joueurs.'}{' '}
                        Elles arriveront ici : tu les gagneras en relevant les défis du club.
                      </Text>
                    </View>
                  )}
                </View>
              )
            ) : null}

            {/* LES DÉFIS (15/12/2026), onglet à part depuis le 16/12/2026 : un
              club peut en lancer plusieurs. Toucher un bloc montre ses
              missions ; une carte touchée s'ouvre en grand dans VOLT CLUB. */}
            {connecte && onglet === 'defis' ? (
              !club ? (
                <ActivityIndicator color={THEME.orange} style={styles.attente} />
              ) : (
                <View style={styles.section}>
                  <Text style={styles.sectionTitre}>Les défis</Text>
                  {club.defis.length > 0 ? (
                    <>
                      <Text style={styles.carteAide}>
                        Touche un défi pour voir ses missions. Réussis-les dans l’ordre : chacune débloque ses cartes.
                      </Text>
                      {club.defis.map((d) => (
                        <DefiVolt
                          key={d.id}
                          defi={d}
                          cartes={club.cartes}
                          onCarte={(c) => navigation.navigate('VoltClub', { venueId, venueName, carteId: c.id })}
                        />
                      ))}
                    </>
                  ) : (
                    <View style={[styles.clubVide, shadowCard]}>
                      <Ionicons name="trophy-outline" size={26} color={THEME.inkSoft} />
                      <Text style={styles.clubVideTexte}>
                        {venueName ? `${venueName} n’a pas encore lancé de défi.` : 'Ce club n’a pas encore lancé de défi.'} Ils arriveront
                        ici.
                      </Text>
                    </View>
                  )}
                </View>
              )
            ) : null}
          </ScrollView>
        </>
      )}
    </View>
  );
}

type Onglet = 'carte' | 'collection' | 'defis';

/**
 * LES ONGLETS DE MON VOLT (16/12/2026) : « Ma carte » (la carte, les Éclairs,
 * les récompenses), « Collection », « Défis ». La pastille de « Collection »
 * dit qu'une carte attend d'être découverte ; celle de « Défis », combien le
 * club en a lancé.
 */
function Onglets({ actif, onChange, aReveler, defis }: { actif: Onglet; onChange: (o: Onglet) => void; aReveler: number; defis: number }) {
  const items: { id: Onglet; libelle: string; pastille: number; alerte: boolean }[] = [
    { id: 'carte', libelle: 'Ma carte', pastille: 0, alerte: false },
    { id: 'collection', libelle: 'Collection', pastille: aReveler, alerte: true },
    { id: 'defis', libelle: 'Défis', pastille: defis, alerte: false },
  ];
  return (
    <View style={styles.onglets} accessibilityRole="tablist">
      {items.map((it) => {
        const choisi = it.id === actif;
        return (
          <Pressable
            key={it.id}
            style={[styles.onglet, choisi && styles.ongletActif]}
            onPress={() => onChange(it.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: choisi }}
          >
            <Text style={[styles.ongletTexte, choisi && styles.ongletTexteActif]} numberOfLines={1}>
              {it.libelle}
            </Text>
            {it.pastille > 0 ? (
              <View style={[styles.ongletPastille, it.alerte ? styles.ongletPastilleAlerte : choisi ? styles.ongletPastilleBlanche : null]}>
                <Text style={[styles.ongletPastilleTexte, !it.alerte && choisi && { color: THEME.orangeDark }]}>{it.pastille}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * L'ENTRÉE VOLT CLUB (08/12/2026, ADR-0027) : trois cartes en éventail, le
 * compte de l'album, et une pastille quand des cartes attendent d'être
 * révélées. Sombre comme l'écran qu'elle ouvre.
 */
function EntreeVoltClub({ club, aReveler, onPress }: { club: VoltClub; aReveler: number; onPress: () => void }) {
  const album = compteAlbum(club.cartes);
  // L'éventail : d'abord les cartes à soi, puis les autres (verrouillées).
  const montrees = [...club.cartes.filter((c) => c.gagnee), ...club.cartes.filter((c) => !c.gagnee && !c.revendue)].slice(0, 3);
  return (
    <Pressable
      style={({ pressed }) => [styles.club, shadowCard, pressed && { opacity: 0.9 }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`VOLT CLUB, ${libelleAlbum(album)}${aReveler > 0 ? `, ${aReveler} à découvrir` : ''}`}
    >
      <FondCollection url={club.fondUrl} arrondi={20} />
      <View style={styles.clubEventail}>
        {montrees.map((c, i) => (
          <View
            key={c.id}
            style={[styles.clubCarte, { left: i * 22, transform: [{ rotate: `${(i - 1) * 8}deg` }], zIndex: i === 1 ? 2 : 1 }]}
          >
            <CarteJoueur carte={{ ...c, nouvelle: false }} largeur={46} />
          </View>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.clubTitre} numberOfLines={1}>
          VOLT CLUB
        </Text>
        <Text style={styles.clubSous} numberOfLines={1}>
          {album.gagnees} / {album.total} cartes de joueurs
        </Text>
        {aReveler > 0 ? (
          <View style={styles.clubPastille}>
            <Text style={styles.clubPastilleTexte}>{aReveler > 1 ? `${aReveler} nouvelles cartes` : 'Nouvelle carte'}</Text>
          </View>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
    </Pressable>
  );
}

/**
 * La frise : les paliers à égale distance, l'avancée en blanc, et sur chaque
 * cran SON BLASON (15/12/2026) — en couleur une fois gagné (pour toujours),
 * en pointillés tant qu'il reste à gagner.
 */
function Frise({
  paliers,
  disponible,
  blasons,
}: {
  paliers: PalierRewardsLieu[];
  disponible: number;
  blasons: { eclairs: number; blasonUrl?: string | null }[];
}) {
  const avance = avancementFrise(
    paliers.map((p) => p.eclairs),
    disponible,
  );
  const n = paliers.length;
  return (
    <View style={styles.frise} accessibilityLabel={`Frise des paliers, ${Math.round(avance * 100)} %`}>
      <View style={styles.friseRail}>
        <View style={[styles.friseAvance, { width: `${avance * 100}%` }]} />
      </View>
      {paliers.map((p, i) => {
        const atteint = disponible >= p.eclairs;
        const gagne = blasons.find((b) => b.eclairs === p.eclairs);
        return (
          <View
            key={p.id}
            style={[styles.friseCran, { left: `${((i + 1) / n) * 100}%` }]}
            accessibilityLabel={`Blason ${p.nom}, ${gagne ? 'gagné' : 'à gagner'}`}
          >
            <Blason taille={34} couleur={p.couleur ?? null} imageUrl={gagne?.blasonUrl ?? p.blasonUrl ?? null} gagne={!!gagne} />
            <Text style={[styles.friseSeuil, !atteint && styles.friseSeuilVerrouille]}>{formaterEclairs(p.eclairs)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const CRAN = 44;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  vide: { color: THEME.inkSoft, fontSize: 14.5, textAlign: 'center', fontFamily: HEAD.medium, lineHeight: 21 },
  scroll: { padding: 16, gap: 16 },
  attente: { marginTop: 32 },

  onglets: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 2,
    padding: 4,
    borderRadius: 999,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  onglet: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: 999 },
  ongletActif: { backgroundColor: THEME.orange },
  ongletTexte: { color: THEME.inkSoft, fontSize: 14, fontFamily: HEAD.bold },
  ongletTexteActif: { color: '#fff' },
  ongletPastille: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: THEME.grey,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ongletPastilleAlerte: { backgroundColor: THEME.ink },
  ongletPastilleBlanche: { backgroundColor: '#fff' },
  ongletPastilleTexte: { color: '#fff', fontSize: 11, fontFamily: HEAD.extrabold },

  hero: { backgroundColor: THEME.orange, borderRadius: 24, paddingTop: 22, paddingBottom: 18, paddingHorizontal: 20, alignItems: 'center' },
  heroLigne: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  solde: { alignItems: 'center', paddingTop: 4 },
  soldeTotal: { color: THEME.ink, fontSize: 48, fontFamily: HEAD.extrabold, letterSpacing: -1.5 },
  soldeUnite: { color: THEME.ink, fontSize: 15, fontFamily: HEAD.bold, marginTop: -4 },
  soldeRattraper: { color: THEME.inkSoft, fontSize: 12.5, lineHeight: 17, fontFamily: HEAD.medium, marginTop: 8, textAlign: 'center' },
  soldeSous: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: HEAD.medium, marginTop: 6 },
  soldeProchain: { color: THEME.ink, fontSize: 13.5, fontFamily: HEAD.bold, marginTop: 4, textAlign: 'center' },
  heroInvite: { color: '#fff', fontSize: 17, fontFamily: HEAD.bold, textAlign: 'center', marginTop: 6 },
  boutonBlanc: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22, marginTop: 14 },
  boutonBlancTexte: { color: THEME.orangeDark, fontFamily: HEAD.bold, fontSize: 14.5 },

  frise: { alignSelf: 'stretch', height: 66, marginTop: 14, marginRight: CRAN / 2, marginLeft: 4 },
  friseRail: { position: 'absolute', left: 0, right: 0, top: 14, height: 6, borderRadius: 3, backgroundColor: THEME.border },
  friseAvance: { height: 6, borderRadius: 3, backgroundColor: THEME.orange },
  friseCran: { position: 'absolute', top: 0, width: CRAN, marginLeft: -CRAN / 2, alignItems: 'center', gap: 2 },
  friseSeuil: { color: THEME.ink, fontSize: 11.5, fontFamily: HEAD.bold },
  friseSeuilVerrouille: { color: THEME.grey },

  club: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.ink,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  clubEventail: { width: 46 + 2 * 22, height: 66 },
  clubCarte: { position: 'absolute', top: 2 },
  clubTitre: { color: '#fff', fontSize: 17, fontFamily: HEAD.extrabold, letterSpacing: 1 },
  clubSous: { color: 'rgba(255,255,255,0.78)', fontSize: 13, fontFamily: HEAD.semibold, marginTop: 2 },
  clubPastille: {
    alignSelf: 'flex-start',
    backgroundColor: THEME.orange,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 6,
  },
  clubVide: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 20, padding: 16 },
  clubVideTexte: { flex: 1, color: THEME.inkSoft, fontSize: 13, lineHeight: 19, fontFamily: HEAD.medium },
  clubPastilleTexte: { color: '#fff', fontSize: 11.5, fontFamily: HEAD.extrabold },

  enCours: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: THEME.orangeSoft,
    padding: 14,
  },
  enCoursTitre: { color: THEME.ink, fontSize: 15, fontFamily: HEAD.bold },
  enCoursSous: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: HEAD.medium, marginTop: 2 },

  section: { gap: 14 },
  sectionTitre: { color: THEME.ink, fontSize: 19, fontFamily: HEAD.extrabold, letterSpacing: -0.3 },
  sectionLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lien: { color: THEME.orangeDark, fontSize: 14, fontFamily: HEAD.bold },
  carteAide: { color: THEME.inkSoft, fontSize: 13, lineHeight: 19, fontFamily: HEAD.medium },
  palier: { gap: 10 },
  palierTete: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  palierSeuil: { color: THEME.ink, fontSize: 16, fontFamily: HEAD.extrabold },
  palierNom: { flex: 1, color: THEME.inkSoft, fontSize: 14, fontFamily: HEAD.semibold, marginLeft: 4 },
  palierManque: { color: THEME.grey, fontSize: 12.5, fontFamily: HEAD.semibold },
  produits: { gap: 12, paddingRight: 4 },
  produit: { width: 148, borderRadius: 20, padding: 12, gap: 8 },
  produitVerrouille: { opacity: 0.5 },
  produitVisuel: { height: 78, alignItems: 'center', justifyContent: 'center' },
  produitImage: { width: 84, height: 78 },
  produitNom: { color: '#fff', fontSize: 15, fontFamily: HEAD.bold, minHeight: 38 },
  utiliser: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 8, alignItems: 'center' },
  utiliserInactif: { backgroundColor: 'rgba(255,255,255,0.85)' },
  utiliserTexte: { fontSize: 13.5, fontFamily: HEAD.extrabold },

  carte: { backgroundColor: THEME.surface, borderRadius: 18, borderWidth: 1, borderColor: THEME.border, padding: 16, gap: 12 },
  carteTitre: { color: THEME.ink, fontSize: 16, fontFamily: HEAD.bold },

  mouvement: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mouvementLibelle: { color: THEME.ink, fontSize: 14, fontFamily: HEAD.semibold },
  mouvementDate: { color: THEME.grey, fontSize: 12, fontFamily: HEAD.medium, marginTop: 2 },
  mouvementEclairs: { color: THEME.orangeDark, fontSize: 15, fontFamily: HEAD.bold },
  mouvementNegatif: { color: THEME.inkSoft },

  bouton: { backgroundColor: THEME.orange, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22 },
  boutonTexte: { color: '#fff', fontFamily: HEAD.bold, fontSize: 14.5 },
});
