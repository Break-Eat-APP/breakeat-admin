import type { CommandeFlaix } from '@lib/api/mobile-api';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  NavigationContainer,
  type LinkingOptions,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuthStore } from '@store/auth.store';
import { LoginScreen } from '@screens/login.screen';
import { MotDePasseOublieScreen } from '@screens/mot-de-passe-oublie.screen';
import { VenueDiscoveryScreen } from '@screens/venue-discovery.screen';
import { OrderHistoryScreen } from '@screens/order-history.screen';
import { EventHomeScreen } from '@screens/event-home.screen';
import { FlaixOrderScreen } from '@screens/flaix-order.screen';
import { SupplierCatalogScreen } from '@screens/supplier-catalog.screen';
import { CartScreen } from '@screens/cart.screen';
import { SlotSelectorScreen } from '@screens/slot-selector.screen';
import { CheckoutScreen } from '@screens/checkout.screen';
import { OrderConfirmationScreen } from '@screens/order-confirmation.screen';
import { OrderTrackingScreen } from '@screens/order-tracking.screen';
import { ProfileScreen } from '@screens/profile.screen';
import { PartnersScreen } from '@screens/partners.screen';
import { AppBottomBar } from '@components/app-bottom-bar';
import { navigationRef } from '@navigation/nav-ref';
import { THEME } from '@lib/theme';

/**
 * Navigation de production — pivot click-and-collect.
 *
 * Un SEUL Stack pour tous les écrans, surmonté d'une barre du bas PERSISTANTE
 * (cf. AppBottomBar) rendue en overlay : Lieux · Mes commandes · Panier restent
 * accessibles partout, façon application native. L'auth (`Login`) reste une
 * modale jamais bloquante.
 */
export type RootStackParamList = {
  // Destinations principales (barre du bas)
  Lieux: undefined;
  Commandes: undefined;
  Cart: undefined;

  // Profil / Menu
  Profile: undefined;
  Partners: undefined;

  // Auth (optionnelle, non bloquante)
  Login: { pendingEventId?: string; defaultTab?: 'login' | 'register' } | undefined;

  // Flux de commande / deep links
  Notifications: undefined;
  QRScanner: undefined;
  EventHome: { eventId: string };
  /**
   * LA SAISON D'UN LIEU — le calendrier, et la porte de la commande.
   *
   * `venueName` n'est qu'un repli pour le bandeau pendant le chargement :
   * l'écran relit le lieu au serveur, car tout ce qui compte (la case ouverte,
   * l'heure d'ouverture, le lien du jour) change avec l'horloge.
   */
  Saison: { venueId: string; venueName?: string };
  /** Rewards (05/12/2026, ADR-0021) : les Éclairs du client dans un lieu, et la liste de ses lieux. */
  RewardsLieu: { venueId: string; venueName?: string };
  /** Une récompense demandée : son QR code tournant, à montrer à la buvette. */
  Recompense: { recompenseId: string; venueName?: string };
  MesRewards: undefined;
  /** VOLT (06/12/2026) : comment marche le programme de fidélité. */
  InfosVolt: undefined;
  /** VOLT CLUB (08/12/2026, ADR-0027) : les cartes de joueurs d'un lieu et ses défis. */
  VoltClub: { venueId: string; venueName?: string; carteId?: string };
  /**
   * Le relais Flaix. `url` est l'adresse RESOLUE par le serveur pour le match
   * en cours — l'app ne la fabrique jamais elle-meme.
   */
  FlaixOrder: {
    venueId: string;
    flaixVenueId: string | null;
    url?: string | null;
    venueName?: string;
  };
  SupplierCatalog: { eventId: string; supplierId: string };
  /** `puisPartager` : on vient de « Partager l'addition » — revenir au panier, pas au paiement. */
  SlotSelector: { eventId: string; puisPartager?: boolean };
  Checkout: undefined;
  OrderConfirmation: {
    orderId: string;
    publicOrderNumber: string;
    /** Le numéro court du jour — celui qu'on annonce au comptoir. */
    dailyNumber?: number | null;
    totalCents: number;
    buvettePlanUrl?: string | null;
  };
  /** PHASE 25 — l'ardoise partagee. Ouverte aussi depuis un navigateur, sans compte. */
  Split: { code: string };
  /** La page du bon envoyé à un proche, ouverte sans compte (1.7.180). */
  Bon: { code: string };
  OrderTracking: { orderId: string };
  /** Le suivi BreakEat d'une commande Flaix (27/11/2026) : la commande lue par « Mes commandes ». */
  SuiviFlaix: { commande: CommandeFlaix };
  /** Service client : les motifs, et un message déjà préparé. */
  Aide: undefined;
  /** Les quatre documents légaux, regroupés. */
  InformationsLegales: undefined;
  /** Un document en entier. La clé dit lequel — voir `lib/textes-legaux.ts`. */
  DocumentLegal: { cle: 'mentions' | 'confidentialite' | 'cgu' | 'cgv' };
  /**
   * « Mot de passe oublié » — code à six chiffres reçu par courriel.
   *
   * SANS PARAMÈTRE, et sans l'adresse déjà saisie à la connexion : le client
   * la retape. C'est voulu — il doit choisir en conscience la boîte qu'il va
   * ouvrir, et il arrive ici précisément parce que quelque chose de son
   * identifiant ne va pas.
   */
  MotDePasseOublie: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Deep link : breakeat://event/<eventId> → EventHome */
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['breakeat://'],
  config: {
    screens: {
      EventHome: 'event/:eventId',
    },
  },
};

export function RootNavigator() {
  const { isLoading, rehydrate, token } = useAuthStore();
  const [routeName, setRouteName] = useState<string | undefined>(undefined);

  // Réhydrate la session depuis AsyncStorage au premier montage.
  useEffect(() => {
    void rehydrate();
  }, [rehydrate]);

  if (isLoading) {
    // Garde le splash visible pendant le chargement de session.
    return null;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      linking={linking}
      onReady={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
      onStateChange={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
    >
      <View style={{ flex: 1, backgroundColor: THEME.bg }}>
        <Stack.Navigator
          initialRouteName={token ? 'Lieux' : 'Login'}
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: THEME.bg },
          }}
        >
          {/* Destinations principales */}
          <Stack.Screen name="Lieux" component={VenueDiscoveryScreen} />
          <Stack.Screen name="Commandes" component={OrderHistoryScreen} />
          <Stack.Screen name="Cart" component={CartScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="Partners" component={PartnersScreen} />

          {/* Auth — plein écran au premier lancement, modale depuis l'intérieur */}
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="MotDePasseOublie" component={MotDePasseOublieScreen} />

          {/* Flux de commande / deep links */}
          <Stack.Screen
            name="QRScanner"
            getComponent={() => require('@screens/qr-scanner.screen').QRScannerScreen}
          />
          <Stack.Screen name="EventHome" component={EventHomeScreen} />
          <Stack.Screen name="FlaixOrder" component={FlaixOrderScreen} />
          <Stack.Screen name="SupplierCatalog" component={SupplierCatalogScreen} />
          <Stack.Screen name="SlotSelector" component={SlotSelectorScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
          <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
        </Stack.Navigator>

        {/* Barre du bas persistante — au-dessus de tous les écrans */}
        <AppBottomBar currentRoute={routeName} />
      </View>
    </NavigationContainer>
  );
}
