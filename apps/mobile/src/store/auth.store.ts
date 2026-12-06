import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { changerDeComptePush, oublierPush } from '@lib/push-notifications';
import { oublierLesFiches } from '@lib/lieu-en-memoire';
import { oublierFichesSurTelephone } from '@lib/fiches-sur-telephone';
import { oublierLieuxRecents } from '@lib/lieux-recents';

const TOKEN_KEY = 'break_eat_token';
const REFRESH_KEY = 'break_eat_refresh';
const USER_KEY = 'break_eat_user';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  /** L'avatar choisi (06/12/2026) : l'accueil le montre sans relire le profil. */
  avatarId?: string | null;
}

interface AuthState {
  token: string | null;
  /**
   * Jeton de renouvellement (7 jours). Le jeton d'accès, lui, ne vit que 15
   * minutes : sans celui-ci, un client qui prend le temps de payer sur la page
   * Stripe revient dans une app qui l'a déconnecté.
   */
  refreshToken: string | null;
  user: AuthUser | null;
  isLoading: boolean;

  /** Called at app startup to rehydrate from AsyncStorage */
  rehydrate: () => Promise<void>;

  /** Called after a successful login API call */
  setAuth: (token: string, user: AuthUser, refreshToken?: string | null) => Promise<void>;
  /** Remplace le seul jeton d'accès, après un renouvellement réussi. */
  setToken: (token: string, refreshToken?: string | null) => Promise<void>;

  /**
   * Recopie ce que le serveur dit du compte (nom affiché, avatar) dans la copie
   * gardée sur le téléphone (06/12/2026) — même compte seulement.
   */
  majCompte: (maj: { id: string; displayName?: string; avatarId?: string | null }) => Promise<void>;

  /** Called on logout */
  clearAuth: () => Promise<void>;
}

/** Le compte encore enregistré sur le téléphone, s'il y en a un. */
async function idDuCompteEnregistre(): Promise<string | null> {
  try {
    const brut = await AsyncStorage.getItem(USER_KEY);
    return brut ? ((JSON.parse(brut) as Partial<AuthUser>).id ?? null) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  refreshToken: null,
  user: null,
  isLoading: true,

  rehydrate: async () => {
    try {
      const [token, refreshToken, userJson] = await Promise.all([
        AsyncStorage.getItem(TOKEN_KEY),
        AsyncStorage.getItem(REFRESH_KEY),
        AsyncStorage.getItem(USER_KEY),
      ]);
      set({
        token,
        refreshToken,
        user: userJson ? (JSON.parse(userJson) as AuthUser) : null,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  setAuth: async (token, user, refreshToken) => {
    // UN AUTRE COMPTE se connecte sans déconnexion préalable (session
    // expirée, changement de compte) : les copies du précédent partent.
    const precedent = get().user?.id ?? (await idDuCompteEnregistre());
    if (precedent && precedent !== user.id) {
      oublierLesFiches();
      await Promise.all([oublierFichesSurTelephone(), oublierLieuxRecents()]);
    }
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, token),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
      refreshToken
        ? AsyncStorage.setItem(REFRESH_KEY, refreshToken)
        : AsyncStorage.removeItem(REFRESH_KEY),
    ]);
    set({ token, user, refreshToken: refreshToken ?? null });
    // Le jeton push n'est plus « déjà inscrit » : le nouveau compte doit
    // l'enregistrer pour lui (04/12/2026, « aucun appareil inscrit »).
    // APRÈS la pose du jeton, et non avant : un enregistrement parti avec le
    // jeton de l'ancien compte pendant les écritures ci-dessus garderait
    // sinon la nouvelle génération et ferait croire le téléphone inscrit
    // pour le nouveau compte. Ici, il est forcément de l'ancienne : il est
    // retiré, et l'effet `[token]` d'`App.expo.tsx` inscrit le nouveau compte.
    if (precedent !== user.id) changerDeComptePush();
  },

  setToken: async (token, refreshToken) => {
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, token),
      refreshToken ? AsyncStorage.setItem(REFRESH_KEY, refreshToken) : Promise.resolve(),
    ]);
    set((etat) => ({ token, refreshToken: refreshToken ?? etat.refreshToken }));
  },

  majCompte: async (maj) => {
    const actuel = get().user;
    if (!actuel || actuel.id !== maj.id) return;
    const suivant: AuthUser = {
      ...actuel,
      ...(maj.displayName !== undefined ? { displayName: maj.displayName } : {}),
      ...(maj.avatarId !== undefined ? { avatarId: maj.avatarId } : {}),
    };
    if (suivant.displayName === actuel.displayName && suivant.avatarId === actuel.avatarId) return;
    set({ user: suivant });
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(suivant));
  },

  clearAuth: async () => {
    // Le jeton push part avec le compte : sinon l'appareil continuerait de
    // recevoir les campagnes du club de l'ancien utilisateur — y compris entre
    // les mains de quelqu'un d'autre.
    await oublierPush();
    // Les copies des lieux et des calendriers partent aussi (audit Codex du
    // 01/12/2026) : elles peuvent contenir les événements PRIVÉS des groupes
    // de ce compte, qu'un autre compte n'a pas à voir sur ce téléphone.
    oublierLesFiches();
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(REFRESH_KEY),
      AsyncStorage.removeItem(USER_KEY),
      oublierFichesSurTelephone(),
      oublierLieuxRecents(),
    ]);
    set({ token: null, refreshToken: null, user: null });
  },
}));
