import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { Eclair } from '@components/eclair';
import { MotVolt } from '@components/mot-volt';
import { Blason } from '@components/blason';
import { HEAD, THEME, shadowCard } from '@lib/theme';

/**
 * « VOLT, COMMENT ÇA MARCHE » (06/12/2026, Rémi : « comme Burger King, les
 * renseignements sur le programme pour expliquer comment ça fonctionne »).
 * Ouvert par « Plus d'infos » au-dessus de la carte VOLT, et depuis le 07/12
 * par le profil (« VOLT, comment ça marche »). Le logo : le mot VOLT de Rémi. Les règles écrites
 * ici sont celles du serveur : ADR-0021 (Éclairs, paliers, saison), ADR-0022
 * (avatars), décisions du 06/12 (carte, blasons). Une règle qui change change
 * aussi ce texte.
 */
export function InfosVoltScreen() {
  const espaceBas = useBottomBarSpace();
  return (
    <View style={styles.root}>
      <PageHeader title="VOLT, comment ça marche" />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas + 16 }]}>
        <View style={[styles.hero, shadowCard]}>
          <Eclair taille={64} teinte="jaune" />
          <MotVolt taille={44} />
          <Text style={styles.heroTexte}>
            Le programme de fidélité de BreakEat. Commande depuis l’app, gagne des Éclairs à chaque commande, et
            échange-les contre des produits offerts par ton club.
          </Text>
        </View>

        <Section icone="card-outline" titre="Ta carte VOLT">
          Elle est en haut de l’écran VOLT de chaque lieu, avec ton QR code et ton code à 9 caractères. Montre-la au
          comptoir et dis ce que tu veux : l’équipe scanne ta carte et décompte tes Éclairs quand elle te remet ton
          produit. Ton QR code change toutes les 30 secondes : personne ne peut utiliser tes Éclairs avec une photo de
          ta carte.
        </Section>

        <Section icone="flash-outline" titre="Gagne des Éclairs">
          Commande depuis BreakEat en étant connecté. Chaque euro dépensé te rapporte des Éclairs (le nombre dépend du
          lieu), crédités dès que ta commande est récupérée à la buvette. Tes Éclairs appartiennent au lieu où tu les as
          gagnés.
        </Section>

        <Section icone="podium-outline" titre="Franchis les paliers">
          Chaque lieu a ses paliers (par exemple 200, 300, 500 Éclairs), avec 1 à 6 produits au choix chacun. La frise
          te montre où tu en es et combien il te manque pour le prochain.
        </Section>

        <Section icone="gift-outline" titre="Dépense quand tu veux">
          Le plus simple : montre ta carte VOLT au comptoir. Tu peux aussi choisir ton produit avant, avec « Utiliser » :
          tes Éclairs sont mis de côté 15 minutes et un QR code s’affiche, à montrer à la buvette. Dans les deux cas, ils
          ne sont dépensés que quand on te remet ton produit. Tu peux aussi les garder pour un palier plus haut.
        </Section>

        <View style={[styles.section, shadowCard]}>
          <View style={styles.sectionTete}>
            <Ionicons name="ribbon-outline" size={20} color={THEME.orange} />
            <Text style={styles.sectionTitre}>Collectionne les blasons</Text>
          </View>
          <View style={styles.blasons}>
            <Blason taille={56} couleur="#3B82F6" imageUrl={null} gagne />
            <Blason taille={56} couleur="#F59E0B" imageUrl={null} gagne />
            <Blason taille={56} couleur={null} imageUrl={null} gagne={false} />
          </View>
          <Text style={styles.sectionTexte}>
            Chaque palier atteint te donne le blason du club, gagné pour toujours — même si tu dépenses tes Éclairs
            ensuite. Ce sont les Éclairs gagnés pendant la saison qui comptent.
          </Text>
        </View>

        <Section icone="happy-outline" titre="Débloque des avatars">
          Six avatars se gagnent par exploits : ta première récompense (Collector), 5 matchs (Événement), 10 commandes
          récupérées (Chef), puis 1 000, 2 500 et 5 000 Éclairs gagnés (All-Star, Légende, VIP BreakEat). Touche un
          cadenas dans le choix de ton avatar pour voir où tu en es.
        </Section>

        <Section icone="albums-outline" titre="VOLT CLUB, les cartes de joueurs">
          Certains clubs ont leurs cartes de joueurs à collectionner : communes, rares ou légendaires. Chacune se
          débloque par un défi du club (par exemple « Commande à 3 matchs d’affilée ») ; un défi compte jusqu’à 5
          missions, à réussir dans l’ordre. Une carte gagnée se révèle en grand et rejoint ton album, dans « Mon VOLT »
          du lieu. Tu peux la revendre au club contre des Éclairs, au prix qu’il fixe : elle quitte alors ton album, pour
          de bon.
        </Section>

        <Section icone="calendar-outline" titre="Une saison, un compteur">
          Tes Éclairs repartent de zéro le 1er juillet, au début de chaque saison sportive. Tes blasons et tes avatars,
          eux, restent.
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ icone, titre, children }: { icone: keyof typeof Ionicons.glyphMap; titre: string; children: React.ReactNode }) {
  return (
    <View style={[styles.section, shadowCard]}>
      <View style={styles.sectionTete}>
        <Ionicons name={icone} size={20} color={THEME.orange} />
        <Text style={styles.sectionTitre}>{titre}</Text>
      </View>
      <Text style={styles.sectionTexte}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 16, gap: 14 },
  hero: { backgroundColor: THEME.orange, borderRadius: 24, padding: 22, alignItems: 'center', gap: 6 },
  heroTexte: { color: '#fff', fontSize: 14.5, lineHeight: 21, textAlign: 'center', fontFamily: HEAD.medium },
  section: { backgroundColor: THEME.surface, borderRadius: 18, padding: 16, gap: 10 },
  sectionTete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitre: { color: THEME.ink, fontSize: 16.5, fontFamily: HEAD.bold },
  sectionTexte: { color: THEME.inkSoft, fontSize: 14, lineHeight: 21 },
  blasons: { flexDirection: 'row', gap: 12 },
});
