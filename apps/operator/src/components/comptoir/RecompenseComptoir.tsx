'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Gift, X, Zap } from 'lucide-react';
import { BRAND } from '@break-eat/brand';
import {
  infosComptoir,
  lireRecompenseAuComptoir,
  refuserAuComptoir,
  remettreAuComptoir,
  type RecompenseAuComptoir,
} from '@/lib/api/comptoir-client';
import { messageDErreur } from '@/lib/api/orders-client';
import { CadreComptoir, Erreur, RondOk, boutonPrincipal, boutonSecondaire, carte, champ, eclairs } from './CadreComptoir';

export type SaisieRecompense = { u: string; t: number; s: string } | { code: string } | { connue: RecompenseAuComptoir };

/**
 * UNE RÉCOMPENSE DEMANDÉE DANS L'APP (« Utiliser »), AU TÉLÉPHONE DU COMPTOIR
 * (16/12/2026) : scannée, tapée (code à 6 caractères) ou ouverte depuis la
 * carte du client. « Remettre » décompte ses Éclairs, une seule fois ;
 * « Refuser » les rend au client.
 */
export function RecompenseComptoir({ saisie, retour }: { saisie: SaisieRecompense; retour?: () => void }) {
  const infos = infosComptoir();
  const [r, setR] = useState<RecompenseAuComptoir | null>('connue' in saisie ? saisie.connue : null);
  const [chargement, setChargement] = useState(!('connue' in saisie));
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [refus, setRefus] = useState(false);
  const [motif, setMotif] = useState('');

  const lire = useCallback(async () => {
    if ('connue' in saisie) return;
    setChargement(true);
    setErreur('');
    try {
      setR(await lireRecompenseAuComptoir(saisie));
    } catch (e) {
      setErreur(messageDErreur(e));
    } finally {
      setChargement(false);
    }
  }, [saisie]);

  useEffect(() => {
    void lire();
  }, [lire]);

  const agir = async (action: 'remettre' | 'refuser') => {
    if (!r) return;
    setEnvoi(true);
    setErreur('');
    try {
      setR(action === 'remettre' ? await remettreAuComptoir(r.id) : await refuserAuComptoir(r.id, motif));
      setRefus(false);
    } catch (e) {
      setErreur(messageDErreur(e));
    } finally {
      setEnvoi(false);
    }
  };

  const expiree = r?.etat === 'ACTIVE' && new Date(r.expireLe).getTime() <= Date.now();

  return (
    <CadreComptoir lieu={r?.lieu ?? infos?.lieu} nom={infos?.nom}>
      {chargement ? <div style={{ color: BRAND.grey, fontSize: 15 }}>Lecture de la récompense…</div> : null}
      {erreur ? <Erreur>{erreur}</Erreur> : null}

      {r && r.etat === 'REMISE' ? (
        <section style={{ ...carte, textAlign: 'center' }}>
          <RondOk>
            <Check size={40} strokeWidth={2.6} />
          </RondOk>
          <div style={{ fontSize: 24, fontWeight: 800 }}>
            {r.produitNom} remis à {r.client}
          </div>
          <div style={{ fontSize: 16, color: BRAND.inkSoft }}>{eclairs(r.eclairs)} Éclairs décomptés.</div>
          <div style={{ fontSize: 14, color: BRAND.grey }}>Client suivant : scanne son QR avec l’appareil photo.</div>
        </section>
      ) : r ? (
        <section style={carte}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <Gift size={44} strokeWidth={1.6} color={BRAND.orange} style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 15, color: BRAND.inkSoft }}>
                Pour <b style={{ color: BRAND.ink }}>{r.client}</b>
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{r.produitNom}</div>
              <div style={{ fontSize: 15, color: BRAND.inkSoft, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Zap size={15} fill={BRAND.orange} color={BRAND.orange} /> {eclairs(r.eclairs)} Éclairs
              </div>
            </div>
          </div>

          {r.etat === 'ACTIVE' && !expiree ? (
            refus ? (
              <div style={{ display: 'grid', gap: 10 }}>
                <input
                  value={motif}
                  maxLength={200}
                  onChange={(e) => setMotif(e.target.value)}
                  placeholder="Pourquoi ? (facultatif, ex. plus de soda)"
                  style={champ}
                />
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" disabled={envoi} onClick={() => void agir('refuser')} style={{ ...boutonPrincipal, background: '#dc2626', fontSize: 16 }}>
                    Confirmer le refus
                  </button>
                  <button type="button" disabled={envoi} onClick={() => setRefus(false)} style={boutonSecondaire}>
                    Retour
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button type="button" disabled={envoi} onClick={() => void agir('remettre')} style={boutonPrincipal}>
                  <Check size={22} strokeWidth={2.6} /> {envoi ? 'Un instant…' : 'Remettre'}
                </button>
                <button type="button" disabled={envoi} onClick={() => setRefus(true)} style={{ ...boutonSecondaire, border: 'none', color: BRAND.grey }}>
                  <X size={16} /> Refuser
                </button>
              </>
            )
          ) : r.etat === 'REFUSEE' ? (
            <div style={{ fontSize: 15, color: '#991b1b' }}>
              Refusée{r.motif ? ` (${r.motif})` : ''} : les Éclairs sont rendus au client.
            </div>
          ) : (
            <div style={{ fontSize: 15, color: BRAND.grey }}>Plus rien à remettre : les Éclairs sont rendus au client.</div>
          )}
        </section>
      ) : null}

      {retour ? (
        <button type="button" onClick={retour} style={{ ...boutonSecondaire, border: 'none', color: BRAND.grey }}>
          Retour à sa carte
        </button>
      ) : null}
    </CadreComptoir>
  );
}
