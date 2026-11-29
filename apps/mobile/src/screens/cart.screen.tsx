import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import {
  apiRemplacerArticles,
  apiChoisirCreneau,
  apiCreateCart,
  apiOpenSplit,
  apiSplitEnabled,
  formatPrice,
} from '@lib/api/mobile-api';
import { showAlert } from '@lib/alert';
import { AU_PLUS_VITE, useCartStore } from '@store/cart.store';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { THEME, shadowCard, FONT } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Cart'>;

export function CartScreen({ navigation }: Props) {
  // Espace sous le contenu : la barre flottante ne doit rien recouvrir.
  // Calcule a l'execution car il depend de la zone sure de l'appareil.
  const espaceBas = useBottomBarSpace();
  const {
    items,
    incrementItem,
    decrementItem,
    removeItem,
    totalCents,
    eventId,
    supplierId,
    selectedSlotId,
    selectedSlotLabel,
    clearSlot,
  } = useCartStore();

  const [invitationEnCours, setInvitationEnCours] = useState(false);
  // L'interrupteur est cote serveur : on n'affiche pas un bouton qui refuserait.
  const [ardoisePossible, setArdoisePossible] = useState(false);

  // L'EVENEMENT FAIT PARTIE DE LA QUESTION.
  //
  // L'interrupteur se pose par evenement, par club ou pour tout le monde. Pose
  // sans l'evenement, la question ne portait que sur le flag global : un club
  // dont l'ardoise venait d'etre activee ne voyait pas le bouton apparaitre, et
  // un club pour qui elle venait d'etre coupee le gardait visible jusqu'au clic.
  //
  // Relance quand l'evenement change : le panier suit le lieu, et deux clubs
  // n'ont pas forcement le meme reglage.
  useEffect(() => {
    void apiSplitEnabled(eventId ?? undefined)
      .then((r) => setArdoisePossible(r.enabled))
      .catch(() => setArdoisePossible(false));
  }, [eventId]);

  /**
   * « Partager l'addition » — l'ardoise.
   *
   * On matérialise d'abord le panier côté serveur (il ne vivait que dans le
   * téléphone), puis on ouvre l'ardoise : c'est elle qui porte les articles
   * réclamables. Les convives n'auront rien à installer.
   */
  const handlePartagerAddition = async () => {
    if (!eventId || !supplierId || items.length === 0) return;

    // L'HOTE choisit le creneau, et il le choisit AVANT de partager.
    //
    // La commande est unique : un creneau par convive n'aurait aucun sens, et
    // demander l'heure au dernier payeur ferait dependre le retrait de celui
    // qui traine. L'hote decide, les convives ne font que payer leur part.
    //
    // Sans creneau, l'ardoise partait sans heure de retrait et la tournee
    // arrivait au comptoir en « des que prete ».
    if (!selectedSlotId && selectedSlotLabel !== AU_PLUS_VITE) {
      // Le partage reprend tout seul au retour, une fois le créneau choisi.
      // « Au plus vite » (aucun créneau) vaut choix : il ne relance pas l'écran.
      partageApresCreneau.current = true;
      navigation.navigate('SlotSelector', { eventId, puisPartager: true });
      return;
    }

    setInvitationEnCours(true);
    try {
      const cart = await apiCreateCart(eventId, supplierId);
      // Le contenu voulu, en quantites ABSOLUES — meme raison qu'au paiement.
      // C'etait une boucle d'ajouts, et `POST /carts/:id/items` INCREMENTE :
      // comme `POST /carts` reutilise le panier deja OUVERT, un partage qui
      // echouait apres cette etape faisait doubler les quantites au suivant.
      // Les convives payaient alors une tournee que personne n'avait composee.
      await apiRemplacerArticles(
        cart.id,
        items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      );
      // Le creneau voyage AVEC le panier : l'ardoise en herite, puis la commande.
      // TOUJOURS envoyé, `null` compris (17/11/2026) : « Au plus vite » doit
      // EFFACER un créneau choisi plus tôt sur ce même panier, que le serveur
      // garde tant qu'on ne lui dit rien.
      await apiChoisirCreneau(cart.id, selectedSlotId);
      const split = await apiOpenSplit(cart.id);
      navigation.navigate('Split', { code: split.code });
    } catch (e: unknown) {
      console.warn('Ouverture de l’ardoise échouée:', e);
      showAlert(
        'Partage impossible',
        e instanceof Error ? e.message : "L'addition n'a pas pu être partagée.",
      );
    } finally {
      setInvitationEnCours(false);
    }
  };

  /**
   * LE PARTAGE REPREND APRÈS LE CRÉNEAU (16/11/2026). « Choisir un créneau puis
   * partager » ouvrait le choix du créneau, qui envoyait ensuite au paiement :
   * l'hôte devait revenir en arrière et rappuyer sur « Partager l'addition ».
   */
  const partageApresCreneau = useRef(false);
  useEffect(() => {
    if (partageApresCreneau.current && (selectedSlotId || selectedSlotLabel === AU_PLUS_VITE)) {
      partageApresCreneau.current = false;
      void handlePartagerAddition();
    }
  }, [selectedSlotId, selectedSlotLabel]);

  const handleContinue = () => {
    if (!eventId) return;
    navigation.navigate('SlotSelector', { eventId });
  };

  const handleChangeSlot = () => {
    if (!eventId) return;
    clearSlot();
    navigation.navigate('SlotSelector', { eventId });
  };

  return (
    <View style={styles.root}>
      <PageHeader title="Mon panier" />

      {items.length === 0 ? (
        <View style={styles.centered}>

          <Text style={styles.emptyTitle}>Ton panier est vide</Text>
          <Text style={styles.emptyText}>Ajoutez des articles depuis le catalogue.</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(i) => i.productId}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.productName}</Text>
                  <Text style={styles.itemUnit}>{formatPrice(item.unitPriceCents)} / u</Text>
                </View>

                <View style={styles.qtyControls}>
                  <Pressable style={styles.qtyBtn} onPress={() => decrementItem(item.productId)}>
                    <Text style={styles.qtyBtnText}>−</Text>
                  </Pressable>
                  <Text style={styles.qtyValue}>{item.quantity}</Text>
                  <Pressable style={styles.qtyBtn} onPress={() => incrementItem(item.productId)}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </Pressable>
                </View>

                <Text style={styles.itemTotal}>
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </Text>

                <Pressable onPress={() => removeItem(item.productId)} style={styles.removeBtn} hitSlop={8}>
                  <Ionicons name="close" size={18} color={THEME.grey} />
                </Pressable>
              </View>
            )}
            ListFooterComponent={
              <View style={styles.footer}>
                {/* Creneau — affiche UNIQUEMENT une fois choisi.
                    Avant, un encart « Aucun creneau selectionne » annoncait un
                    manque alors que l'etape suivante est justement de le
                    choisir : il decrivait le parcours normal comme un defaut. */}
                {selectedSlotLabel ? (
                  <View style={[styles.slotBox, styles.slotBoxActive]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.slotLabel}>Créneau sélectionné</Text>
                      <Text style={styles.slotValue}>{selectedSlotLabel}</Text>
                    </View>
                    <Pressable onPress={handleChangeSlot}>
                      <Text style={styles.changeSlot}>Changer</Text>
                    </Pressable>
                  </View>
                ) : null}

                {/* L'ardoise : un seul installe l'app, chacun regle sa part. */}
                {ardoisePossible ? (
                  <Pressable
                    style={({ pressed }) => [styles.inviteBtn, pressed && { opacity: 0.85 }]}
                    onPress={() => void handlePartagerAddition()}
                    disabled={invitationEnCours || !supplierId}
                  >
                    {invitationEnCours ? (
                      <ActivityIndicator size="small" color={THEME.orange} />
                    ) : null}
                    <Text style={styles.inviteBtnText}>
                      {selectedSlotLabel ? 'Partager l’addition' : 'Choisir un créneau puis partager'}
                    </Text>
                  </Pressable>
                ) : null}



                {/* Récapitulatif */}
                <View style={styles.summary}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Sous-total</Text>
                    <Text style={styles.summaryValue}>{formatPrice(totalCents())}</Text>
                  </View>
                  <View style={[styles.summaryRow, styles.totalRow]}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>{formatPrice(totalCents())}</Text>
                  </View>
                </View>
              </View>
            }
          />

          {/* CTA */}
          <View style={[styles.cta, { paddingBottom: espaceBas }]}>
            <Pressable
              style={[styles.ctaBtn, !supplierId && styles.ctaBtnDisabled]}
              onPress={handleContinue}
              disabled={!supplierId}
            >
              <Text style={styles.ctaBtnText}>
                {selectedSlotLabel ? 'Commander →' : 'Choisir un créneau →'}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 10 },
  emptyTitle: { color: THEME.ink, fontSize: 19, fontFamily: FONT.bold },
  emptyText: { color: THEME.inkSoft, fontSize: 14, textAlign: 'center', fontFamily: FONT.regular },

  list: { paddingBottom: 16 },

  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    gap: 10,
  },
  itemInfo: { flex: 1 },
  itemName: { color: THEME.ink, fontSize: 14, fontFamily: FONT.semibold },
  itemUnit: { color: THEME.inkSoft, fontSize: 12, marginTop: 2, fontFamily: FONT.regular },

  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: THEME.orangeTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: { color: THEME.orange, fontSize: 17, fontFamily: FONT.bold, lineHeight: 20 },
  qtyValue: { color: THEME.ink, fontSize: 14, fontFamily: FONT.bold, minWidth: 20, textAlign: 'center' },

  itemTotal: { color: THEME.ink, fontSize: 14, fontFamily: FONT.bold, minWidth: 58, textAlign: 'right' },
  removeBtn: { padding: 2 },

  footer: { paddingHorizontal: 18, paddingTop: 16, gap: 12 },

  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: THEME.orange,
    backgroundColor: THEME.orangeTint,
    marginBottom: 14,
  },
  inviteBtnText: { color: THEME.orange, fontSize: 14.5, fontFamily: FONT.bold },
  groupeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: THEME.orange,
    backgroundColor: THEME.orangeTint,
    marginBottom: 14,
  },
  groupeTitre: { color: THEME.ink, fontSize: 14.5, fontFamily: FONT.bold },
  groupeSub: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: FONT.regular, marginTop: 1 },
  slotBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.bgSubtle,
    borderRadius: THEME.radius.control,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
  },
  slotBoxActive: { backgroundColor: THEME.orangeTint, borderColor: THEME.orangeSoft },
  slotLabel: { color: THEME.inkSoft, fontSize: 12, fontFamily: FONT.regular },
  slotValue: { color: THEME.ink, fontSize: 14, fontFamily: FONT.semibold },
  changeSlot: { color: THEME.orange, fontSize: 13, fontFamily: FONT.bold },

  summary: {
    backgroundColor: THEME.surface,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    gap: 10,
    ...shadowCard,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { color: THEME.inkSoft, fontSize: 14, fontFamily: FONT.regular },
  summaryValue: { color: THEME.ink, fontSize: 14, fontFamily: FONT.semibold },
  totalRow: { borderTopWidth: 1, borderTopColor: THEME.border, paddingTop: 10, marginTop: 2 },
  totalLabel: { color: THEME.ink, fontSize: 16, fontFamily: FONT.bold },
  totalValue: { color: THEME.orange, fontSize: 18, fontFamily: FONT.bold },

  cta: {
    paddingHorizontal: 18,
    paddingTop: 16,
    
    backgroundColor: THEME.bg,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  ctaBtn: {
    backgroundColor: THEME.orange,
    paddingVertical: 16,
    borderRadius: THEME.radius.pill,
    alignItems: 'center',
  },
  ctaBtnDisabled: { opacity: 0.5 },
  ctaBtnText: { color: '#fff', fontSize: 16, fontFamily: FONT.bold },
});
