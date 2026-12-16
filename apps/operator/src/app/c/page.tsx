'use client';

import { useCallback, useEffect, useState } from 'react';
import { Gift, Zap } from 'lucide-react';
import { BRAND, BreakEatLogo } from '@break-eat/brand';
import { LoginForm } from '@/components/LoginForm';
import { SESSION_EXPIREE, lireCarteVolt, messageDErreur, type CarteVolt } from '@/lib/api/orders-client';
import { COMPTOIR_RETIRE, jetonComptoir, type ScanCarte } from '@/lib/api/comptoir-client';
import { CarteComptoir } from '@/components/comptoir/CarteComptoir';
import { PasAutorise } from '@/components/comptoir/PasAutorise';

/**
 * VOLT — LA CARTE MEMBRE SCANNÉE AU COMPTOIR (06/12/2026, décision de Rémi).
 *
 * Le client montre sa carte VOLT ; l'appareil photo de l'opératrice ouvre
 * cette page (`/c?code=…`), ou elle tape les 9 caractères. Elle voit le
 * prénom, les Éclairs et ce que le client peut prendre dans SES lieux.
 * LECTURE SEULE pour l'opératrice connectée.
 *
 * 16/12/2026 (Rémi, ADR-0030) : sur un TÉLÉPHONE DU COMPTOIR (autorisé par le
 * club, sans compte), la même adresse ouvre `CarteComptoir` : un toucher sur
 * « Remettre » décompte les Éclairs. Le QR de la carte porte désormais une
 * preuve qui change toutes les 30 secondes (t, s) : une capture ne sert pas.
 * Sur tout autre téléphone (celui du client) : « Montre ce code à la buvette ».
 */

function lireScan(): ScanCarte {
  if (typeof window === 'undefined') return { code: '' };
  const q = new URLSearchParams(window.location.search);
  const t = Number(q.get('t'));
  const s = q.get('s');
  return { code: q.get('code') ?? '', ...(s && Number.isInteger(t) && t > 0 ? { t, s } : {}) };
}

function lireCode(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('code') ?? '';
}

function Carte({ token }: { token: string }) {
  const [carte, setCarte] = useState<CarteVolt | null>(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [saisie, setSaisie] = useState('');

  const lire = useCallback(
    async (code: string) => {
      setChargement(true);
      setErreur('');
      try {
        setCarte(await lireCarteVolt(token, code));
      } catch (e) {
        setCarte(null);
        setErreur(messageDErreur(e));
      } finally {
        setChargement(false);
      }
    },
    [token],
  );

  useEffect(() => {
    const code = lireCode();
    if (code) void lire(code);
  }, [lire]);

  return (
    <main style={{ minHeight: '100vh', background: BRAND.bgSubtle, padding: '24px 16px' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BreakEatLogo size={32} />
          <strong style={{ fontSize: 20, color: BRAND.ink }}>Carte VOLT</strong>
        </div>

        {chargement ? <p style={{ color: BRAND.grey }}>Lecture de la carte…</p> : null}
        {erreur ? (
          <p style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 12, margin: 0 }}>{erreur}</p>
        ) : null}

        {carte ? (
          <section style={{ background: '#fff', borderRadius: 18, padding: 18, display: 'grid', gap: 14 }}>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: BRAND.ink }}>{carte.client}</div>
              <div style={{ color: BRAND.grey, fontSize: 14, letterSpacing: 1 }}>{carte.code}</div>
            </div>
            {carte.lieux.length === 0 ? (
              <p style={{ color: BRAND.grey, margin: 0 }}>Aucun programme VOLT ouvert dans tes lieux.</p>
            ) : (
              carte.lieux.map((l) => (
                <div key={l.venueId} style={{ borderTop: `1px solid ${BRAND.border}`, paddingTop: 12, display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: BRAND.ink }}>{l.lieu}</strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: BRAND.orangeDark, fontWeight: 800 }}>
                      <Zap size={16} /> {l.disponible.toLocaleString('fr-FR')} Éclairs
                    </span>
                  </div>
                  {l.enCours ? (
                    <div
                      style={{ background: BRAND.orangeTint, color: BRAND.orangeDark, padding: 10, borderRadius: 10, fontWeight: 700 }}
                    >
                      Récompense en cours : {l.enCours.produitNom} — le client doit montrer son QR code de récompense.
                    </div>
                  ) : null}
                  {l.accessibles.length > 0 ? (
                    <div style={{ display: 'grid', gap: 6 }}>
                      <span style={{ fontSize: 13, color: BRAND.grey }}>Ce qu’il peut prendre :</span>
                      {l.accessibles.map((a) => (
                        <div key={a.eclairs} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                          <Gift size={16} color={BRAND.orange} style={{ marginTop: 2 }} />
                          <span style={{ color: BRAND.ink }}>
                            <strong>{a.nom}</strong> ({a.eclairs.toLocaleString('fr-FR')}) : {a.produits.join(', ')}
                          </span>
                        </div>
                      ))}
                      <span style={{ fontSize: 13, color: BRAND.grey }}>
                        Pour le lui donner : il touche « Utiliser » dans l’app, puis tu scannes son QR code de récompense.
                      </span>
                    </div>
                  ) : (
                    <span style={{ fontSize: 14, color: BRAND.grey }}>
                      Rien à prendre pour l’instant
                      {l.prochain ? ` — plus que ${l.prochain.manque.toLocaleString('fr-FR')} Éclairs pour « ${l.prochain.nom} ».` : '.'}
                    </span>
                  )}
                </div>
              ))
            )}
          </section>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (saisie.trim()) void lire(saisie);
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            value={saisie}
            onChange={(e) => setSaisie(e.target.value.toUpperCase())}
            placeholder="Code de la carte (ex. JCW DZU T4N)"
            maxLength={13}
            style={{ flex: 1, padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${BRAND.border}`, fontSize: 16 }}
          />
          <button
            type="submit"
            style={{ padding: '12px 16px', borderRadius: 12, border: 'none', background: BRAND.orange, color: '#fff', fontWeight: 700 }}
          >
            Lire
          </button>
        </form>

        <a href="/" style={{ color: BRAND.grey, fontSize: 13, textAlign: 'center' }}>
          Retour au tableau des commandes
        </a>
      </div>
    </main>
  );
}

export default function PageCarteVolt() {
  const [token, setToken] = useState<string | null>(null);
  const [verifie, setVerifie] = useState(false);
  const [scan, setScan] = useState<ScanCarte | null>(null);
  const [connexion, setConnexion] = useState(false);

  useEffect(() => {
    setToken(localStorage.getItem('operator_token'));
    setScan(jetonComptoir() ? lireScan() : null);
    setVerifie(true);
    const expiree = () => setToken(null);
    const retire = () => setScan(null);
    window.addEventListener(SESSION_EXPIREE, expiree);
    window.addEventListener(COMPTOIR_RETIRE, retire);
    return () => {
      window.removeEventListener(SESSION_EXPIREE, expiree);
      window.removeEventListener(COMPTOIR_RETIRE, retire);
    };
  }, []);

  if (!verifie) return null;
  if (scan) return <CarteComptoir scan={scan} />;
  if (token) return <Carte token={token} />;
  if (connexion) return <LoginForm onLogin={setToken} />;
  return <PasAutorise seConnecter={() => setConnexion(true)} />;
}
