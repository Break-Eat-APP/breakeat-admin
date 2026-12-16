'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Gift, X, Zap } from 'lucide-react';
import { BRAND, BreakEatLogo } from '@break-eat/brand';
import { LoginForm } from '@/components/LoginForm';
import {
  SESSION_EXPIREE,
  lireRecompense,
  messageDErreur,
  refuserRecompense,
  remettreRecompense,
  type RecompenseComptoir,
} from '@/lib/api/orders-client';
import { COMPTOIR_RETIRE, jetonComptoir } from '@/lib/api/comptoir-client';
import { RecompenseComptoir as EcranRecompenseComptoir, type SaisieRecompense } from '@/components/comptoir/RecompenseComptoir';
import { PasAutorise } from '@/components/comptoir/PasAutorise';

/**
 * REWARDS — REMETTRE UNE RÉCOMPENSE AU COMPTOIR (06/12/2026, ADR-0021 point 4 bis).
 *
 * Le client montre le QR code de sa récompense ; l'opératrice le scanne avec
 * l'appareil photo de son téléphone, qui ouvre cette page (`/r?u=…&t=…&s=…`).
 * Si le QR code ne passe pas, elle tape le code à 6 caractères affiché dessous.
 * « Remettre » débite les Éclairs (une seule fois, même appuyé deux fois) ;
 * « Refuser » les rend au client. Le serveur vérifie qu'elle est bien au
 * comptoir DU club du lieu.
 *
 * 16/12/2026 (ADR-0030) : sur un TÉLÉPHONE DU COMPTOIR (sans compte), la même
 * adresse ouvre `RecompenseComptoir` ; sur tout autre téléphone, « Montre ce
 * code à la buvette » (l'opératrice BreakEat peut encore se connecter).
 */

type Etat = RecompenseComptoir['etat'];

const LIBELLE: Record<Etat, { texte: string; fond: string; encre: string }> = {
  ACTIVE: { texte: 'À remettre', fond: BRAND.orangeTint, encre: BRAND.orangeDark },
  REMISE: { texte: 'Remise', fond: '#dcfce7', encre: '#166534' },
  REFUSEE: { texte: 'Refusée', fond: '#fee2e2', encre: '#991b1b' },
  EXPIREE: { texte: 'Expirée', fond: BRAND.bgSubtle, encre: BRAND.grey },
  ANNULEE: { texte: 'Annulée par le client', fond: BRAND.bgSubtle, encre: BRAND.grey },
};

function lireAdresse(): { u: string; t: number; s: string } | null {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const u = q.get('u');
  const t = Number(q.get('t'));
  const s = q.get('s');
  return u && s && Number.isInteger(t) ? { u, t, s } : null;
}

function resteAvant(fin: string, maintenant: number): string {
  const ms = Math.max(0, new Date(fin).getTime() - maintenant);
  const min = Math.floor(ms / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  return `${min}:${String(sec).padStart(2, '0')}`;
}

function Recompense({ token }: { token: string }) {
  const [recompense, setRecompense] = useState<RecompenseComptoir | null>(null);
  const [chargement, setChargement] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [code, setCode] = useState('');
  const [refus, setRefus] = useState(false);
  const [motif, setMotif] = useState('');
  const [maintenant, setMaintenant] = useState(() => Date.now());

  const lire = useCallback(
    async (saisie: { u: string; t: number; s: string } | { code: string }) => {
      setChargement(true);
      setErreur('');
      setRefus(false);
      try {
        setRecompense(await lireRecompense(token, saisie));
      } catch (e) {
        setRecompense(null);
        setErreur(messageDErreur(e));
      } finally {
        setChargement(false);
      }
    },
    [token],
  );

  useEffect(() => {
    const adresse = lireAdresse();
    if (adresse) void lire(adresse);
  }, [lire]);

  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(minuterie);
  }, []);

  const agir = async (action: 'remettre' | 'refuser') => {
    if (!recompense) return;
    setEnvoi(true);
    setErreur('');
    try {
      const r =
        action === 'remettre'
          ? await remettreRecompense(recompense.id, token)
          : await refuserRecompense(recompense.id, token, motif);
      setRecompense(r);
      setRefus(false);
    } catch (e) {
      setErreur(messageDErreur(e));
    } finally {
      setEnvoi(false);
    }
  };

  const etat = recompense
    ? recompense.etat === 'ACTIVE' && new Date(recompense.expireLe).getTime() <= maintenant
      ? 'EXPIREE'
      : recompense.etat
    : null;

  return (
    <main style={{ minHeight: '100vh', background: BRAND.bg, fontFamily: BRAND.font, color: BRAND.ink, padding: '24px 18px' }}>
      <div style={{ maxWidth: 460, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BreakEatLogo size={28} />
          <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: -0.2 }}>Rewards — comptoir</span>
        </div>

        {chargement ? <div style={{ color: BRAND.grey, fontSize: 14 }}>Lecture de la récompense…</div> : null}

        {erreur ? (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 14, padding: 16, color: '#991b1b', fontSize: 15, fontWeight: 600 }}>
            {erreur}
          </div>
        ) : null}

        {recompense && etat ? (
          <div style={{ background: '#fff', borderRadius: 20, boxShadow: BRAND.shadowSoft, padding: 22, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                style={{
                  background: LIBELLE[etat].fond,
                  color: LIBELLE[etat].encre,
                  borderRadius: 999,
                  padding: '4px 12px',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {LIBELLE[etat].texte}
              </span>
              {etat === 'ACTIVE' ? (
                <span style={{ fontSize: 13, color: BRAND.grey }}>Valable encore {resteAvant(recompense.expireLe, maintenant)}</span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <Gift size={44} strokeWidth={1.6} color={BRAND.orange} style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{recompense.produitNom}</div>
                <div style={{ fontSize: 14, color: BRAND.inkSoft, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {recompense.palierNom} · <Zap size={14} fill={BRAND.orange} color={BRAND.orange} /> {recompense.eclairs.toLocaleString('fr-FR')} Éclairs
                </div>
              </div>
            </div>
            <div style={{ fontSize: 15, color: BRAND.inkSoft }}>
              Pour <b style={{ color: BRAND.ink }}>{recompense.client}</b> · {recompense.lieu}
            </div>

            {etat === 'ACTIVE' ? (
              refus ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  <input
                    value={motif}
                    maxLength={200}
                    onChange={(e) => setMotif(e.target.value)}
                    placeholder="Pourquoi ? (facultatif, ex. plus de bière)"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${BRAND.border}`, fontSize: 15 }}
                  />
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="button" disabled={envoi} onClick={() => void agir('refuser')} style={{ ...boutonGros, background: '#dc2626' }}>
                      Confirmer le refus
                    </button>
                    <button type="button" disabled={envoi} onClick={() => setRefus(false)} style={boutonSecondaire}>
                      Retour
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" disabled={envoi} onClick={() => void agir('remettre')} style={{ ...boutonGros, background: BRAND.orange }}>
                    <Check size={22} strokeWidth={2.6} /> {envoi ? 'Un instant…' : 'Remettre'}
                  </button>
                  <button type="button" disabled={envoi} onClick={() => setRefus(true)} style={boutonSecondaire}>
                    <X size={18} /> Refuser
                  </button>
                </div>
              )
            ) : etat === 'REMISE' ? (
              <div style={{ fontSize: 15, color: '#166534', fontWeight: 600 }}>
                Remise
                {recompense.remiseLe
                  ? ` à ${new Date(recompense.remiseLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
                  : ''}{' '}
                : les Éclairs sont débités.
              </div>
            ) : etat === 'REFUSEE' ? (
              <div style={{ fontSize: 15, color: '#991b1b' }}>
                Refusée{recompense.motif ? ` (${recompense.motif})` : ''} : les Éclairs sont rendus au client.
              </div>
            ) : (
              <div style={{ fontSize: 15, color: BRAND.grey }}>Rien à remettre : les Éclairs sont rendus au client.</div>
            )}
          </div>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) void lire({ code: code.trim() });
          }}
          style={{ background: BRAND.bgSubtle, border: `1px solid ${BRAND.border}`, borderRadius: 14, padding: 16, display: 'grid', gap: 10 }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: BRAND.inkSoft }}>
            Le QR code ne passe pas ? Tape le code affiché sous le QR code du client.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={9}
              placeholder="K7M Q2P"
              autoCapitalize="characters"
              autoComplete="off"
              style={{ flex: 1, minWidth: 0, width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${BRAND.border}`, fontSize: 20, letterSpacing: 4, fontFamily: 'monospace' }}
            />
            <button type="submit" disabled={!code.trim() || chargement} style={{ ...boutonSecondaire, flex: '0 0 auto' }}>
              Chercher
            </button>
          </div>
        </form>

        <a href="/" style={{ color: BRAND.grey, fontSize: 13, textAlign: 'center' }}>
          Retour au tableau des commandes
        </a>
      </div>
    </main>
  );
}

const boutonGros: React.CSSProperties = {
  flex: 1,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  padding: '16px 18px',
  borderRadius: 14,
  border: 'none',
  color: '#fff',
  fontSize: 18,
  fontWeight: 800,
  cursor: 'pointer',
};
const boutonSecondaire: React.CSSProperties = {
  flex: '0 0 auto',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  padding: '14px 16px',
  borderRadius: 14,
  border: `1.5px solid ${BRAND.border}`,
  background: '#fff',
  color: BRAND.ink,
  fontSize: 15,
  fontWeight: 700,
  cursor: 'pointer',
};

export default function PageRecompense() {
  const [token, setToken] = useState<string | null>(null);
  const [verifie, setVerifie] = useState(false);
  const [saisie, setSaisie] = useState<SaisieRecompense | null>(null);
  const [comptoir, setComptoir] = useState(false);
  const [connexion, setConnexion] = useState(false);

  useEffect(() => {
    setToken(localStorage.getItem('operator_token'));
    setComptoir(!!jetonComptoir());
    setSaisie(lireAdresse());
    setVerifie(true);
    const expiree = () => setToken(null);
    const retire = () => setComptoir(false);
    window.addEventListener(SESSION_EXPIREE, expiree);
    window.addEventListener(COMPTOIR_RETIRE, retire);
    return () => {
      window.removeEventListener(SESSION_EXPIREE, expiree);
      window.removeEventListener(COMPTOIR_RETIRE, retire);
    };
  }, []);

  if (!verifie) return null;
  if (comptoir && saisie) return <EcranRecompenseComptoir saisie={saisie} />;
  if (token) return <Recompense token={token} />;
  if (connexion) return <LoginForm onLogin={setToken} />;
  return <PasAutorise seConnecter={() => setConnexion(true)} />;
}
