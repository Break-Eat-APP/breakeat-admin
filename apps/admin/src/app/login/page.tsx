'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  setSessionTokens,
  apiLogin,
  apiMeWithMemberships,
  getToken,
  clearSession,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { BreakEatLogo } from '@/components/brand/BreakEatLogo';

// ─── Brand tokens (Phase 11 refonte v2 — sourced from @/lib/brand) ───
const ORANGE = BRAND.orange;
const ORANGE_DARK = BRAND.orangeDark;
const ORANGE_SOFT = BRAND.orangeSoft;
const INK = BRAND.ink;
const GREY = BRAND.grey;
const BORDER = BRAND.border;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Already authenticated? Go to dashboard
  useEffect(() => {
    if (getToken()) router.replace('/dashboard');
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // 1 — Authenticate
      const { user, accessToken, refreshToken } = await apiLogin(email.trim(), password);
      // Le jeton de renouvellement est conserve : sans lui, la session meurt au
      // bout de 15 minutes et le dashboard « saute » au clic suivant.
      setSessionTokens(accessToken, refreshToken);
      localStorage.setItem('admin_user', JSON.stringify(user));

      // 2 — Load memberships to determine which org to work with
      const me = await apiMeWithMemberships();
      const firstMembership = me.memberships[0];

      // UNE INVITATION ATTEND (16/11/2026) : un club a invité ce compte, qui
      // existait déjà. La personne décide d'abord — accepter ou refuser —
      // avant d'entrer où que ce soit.
      if ((me.invitations ?? []).length > 0) {
        router.replace('/invitations');
        return;
      }

      // Arrivé par « Ouvrir son tableau de bord » du back-office (`/ouvrir`) :
      // on reprend CE lieu, si ce compte y a droit — sinon on l'oublie.
      let demande: { club: string; nom: string } | null = null;
      try {
        demande = JSON.parse(localStorage.getItem('admin_club_demande') ?? 'null');
        localStorage.removeItem('admin_club_demande');
      } catch {
        demande = null;
      }
      const membreDuLieu = demande
        ? me.memberships.find((m) => m.organizationId === demande?.club)
        : undefined;
      if (demande && (me.globalRole === 'SUPER_ADMIN' || membreDuLieu)) {
        localStorage.setItem('admin_org_id', demande.club);
        localStorage.setItem(
          'admin_org_name',
          membreDuLieu?.organization.name ?? demande.nom,
        );
        router.replace('/dashboard');
        return;
      }

      if (!firstMembership) {
        // SUPER_ADMIN with no org, or user without membership
        if (me.globalRole === 'SUPER_ADMIN') {
          // SUPER_ADMIN can access the panel without an org
          localStorage.removeItem('admin_org_id');
          localStorage.removeItem('admin_org_name');
        } else {
          clearSession();
          setError("Votre compte n'est membre d'aucune organisation. Contactez un administrateur.");
          setLoading(false);
          return;
        }
      } else {
        localStorage.setItem('admin_org_id', firstMembership.organizationId);
        localStorage.setItem('admin_org_name', firstMembership.organization.name);
      }

      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
      localStorage.removeItem('admin_token');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: BRAND.bg,
        fontFamily: BRAND.font,
        position: 'relative',
        padding: 20,
      }}
    >
      {/* Neutral white background — no decorative shapes (refonte v2) */}

      <form
        onSubmit={handleSubmit}
        style={{
          position: 'relative',
          zIndex: 1,
          background: '#fff',
          borderRadius: 20,
          padding: '44px 40px 30px',
          width: 420,
          maxWidth: '100%',
          // Contour ORANGE complet plutot qu'une bande en haut : la bande
          // paraissait collee, comme un bandeau d'alerte. Un cadre entier
          // designe le bloc lui-meme.
          border: `2px solid ${BRAND.orange}`,
          boxShadow: BRAND.shadowSoft,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          overflow: 'hidden',
        }}
      >

        {/* Brand — the B + éclair logo (single source: BreakEatLogo) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            marginBottom: 6,
          }}
        >
          <BreakEatLogo size={60} showWordmark />
          <div
            style={{
              fontSize: 12,
              color: GREY,
              fontWeight: 500,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
            }}
          >
            Backoffice manager
          </div>
        </div>

        {/* Email */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#44403c' }}>Adresse email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@votre-organisation.com"
            required
            autoComplete="email"
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              border: `1.5px solid ${BORDER}`,
              fontSize: 14.5,
              color: INK,
              background: '#fff',
              outline: 'none',
              transition: 'border-color 0.15s, box-shadow 0.15s',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = ORANGE;
              e.target.style.boxShadow = '0 0 0 3px rgba(253, 64, 0, 0.13)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = BORDER;
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>

        {/* Password */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#44403c' }}>Mot de passe</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              border: `1.5px solid ${BORDER}`,
              fontSize: 14.5,
              color: INK,
              background: '#fff',
              outline: 'none',
              transition: 'border-color 0.15s, box-shadow 0.15s',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = ORANGE;
              e.target.style.boxShadow = '0 0 0 3px rgba(253, 64, 0, 0.13)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = BORDER;
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>

        {/* Mot de passe oublié (29/11/2026) : page publique, hors du groupe protégé. */}
        <Link
          href="/mot-de-passe-oublie"
          style={{ alignSelf: 'flex-end', marginTop: -8, fontSize: 13, color: BRAND.orange, textDecoration: 'none' }}
        >
          Mot de passe oublié ?
        </Link>

        {/* Error */}
        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fca5a5',
              borderRadius: 10,
              padding: '10px 14px',
              color: '#dc2626',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          style={{
            background: loading ? ORANGE_SOFT : ORANGE,
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '14px 0',
            fontWeight: 600,
            fontSize: 15.5,
            cursor: loading ? 'not-allowed' : 'pointer',
            boxShadow: loading ? 'none' : BRAND.shadowButton,
            transition: 'background 0.15s',
            marginTop: 4,
          }}
          onMouseEnter={(e) => {
            if (!loading) e.currentTarget.style.background = ORANGE_DARK;
          }}
          onMouseLeave={(e) => {
            if (!loading) e.currentTarget.style.background = ORANGE;
          }}
        >
          {loading ? 'Connexion en cours…' : 'Se connecter'}
        </button>

        {/* Footer hint */}
        <div
          style={{
            textAlign: 'center',
            fontSize: 12,
            color: GREY,
            marginTop: 2,
          }}
        >
          Accès sécurisé · réservé aux administrateurs
        </div>
      </form>
    </main>
  );
}
