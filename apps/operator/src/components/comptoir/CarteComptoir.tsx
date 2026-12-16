'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Gift, Lock, Zap } from 'lucide-react';
import { BRAND } from '@break-eat/brand';
import {
  decompter,
  infosComptoir,
  lireCarteAuComptoir,
  nouvelleCle,
  type CarteAuComptoir,
  type Decompte,
  type ScanCarte,
} from '@/lib/api/comptoir-client';
import { messageDErreur } from '@/lib/api/orders-client';
import { CadreComptoir, Erreur, RondOk, boutonPrincipal, boutonSecondaire, carte as styleCarte, eclairs } from './CadreComptoir';
import { RecompenseComptoir } from './RecompenseComptoir';

/**
 * LA CARTE VOLT SCANNÉE PAR LE TÉLÉPHONE DU COMPTOIR (16/12/2026, Rémi :
 * « juste une touche pour que les éclairs puissent être décomptés »).
 *
 * Le prénom, les Éclairs disponibles, et chaque produit qu'il peut prendre
 * avec son bouton « Remettre » : UN toucher, le produit est donné et ses
 * Éclairs décomptés. La carte tapée à la main (ou un vieux QR fixe) se lit
 * seulement. Une récompense déjà demandée dans l'app passe en tête.
 */
export function CarteComptoir({ scan }: { scan: ScanCarte }) {
  const infos = infosComptoir();
  const [lue, setLue] = useState<CarteAuComptoir | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [fait, setFait] = useState<Decompte | null>(null);
  const [cle, setCle] = useState(nouvelleCle);
  const [recompenseOuverte, setRecompenseOuverte] = useState(false);

  const lire = useCallback(async () => {
    setChargement(true);
    setErreur('');
    try {
      setLue(await lireCarteAuComptoir(scan));
    } catch (e) {
      setLue(null);
      setErreur(messageDErreur(e));
    } finally {
      setChargement(false);
    }
  }, [scan]);

  useEffect(() => {
    void lire();
  }, [lire]);

  const remettre = async (produitId: string) => {
    if (!scan.t || !scan.s || envoi) return;
    setEnvoi(produitId);
    setErreur('');
    try {
      setFait(await decompter({ code: scan.code, t: scan.t, s: scan.s }, produitId, cle));
    } catch (e) {
      setErreur(messageDErreur(e));
    } finally {
      setEnvoi(null);
    }
  };

  if (recompenseOuverte && lue?.enCours) {
    const e = lue.enCours;
    return (
      <RecompenseComptoir
        saisie={{
          connue: {
            id: e.id,
            etat: 'ACTIVE',
            produitNom: e.produitNom,
            palierNom: '',
            eclairs: e.eclairs,
            client: lue.client,
            lieu: lue.lieu,
            expireLe: e.expireLe,
            remiseLe: null,
            motif: null,
          },
        }}
        retour={() => {
          setRecompenseOuverte(false);
          void lire();
        }}
      />
    );
  }

  return (
    <CadreComptoir lieu={lue?.lieu ?? infos?.lieu} nom={infos?.nom}>
      {chargement ? <div style={{ color: BRAND.grey, fontSize: 15 }}>Lecture de la carte…</div> : null}
      {erreur ? <Erreur>{erreur}</Erreur> : null}

      {fait ? (
        <section style={{ ...styleCarte, textAlign: 'center' }}>
          <RondOk>
            <Check size={40} strokeWidth={2.6} />
          </RondOk>
          <div style={{ fontSize: 24, fontWeight: 800 }}>
            {fait.produitNom} remis à {fait.client}
          </div>
          <div style={{ fontSize: 16, color: BRAND.inkSoft }}>
            {eclairs(fait.eclairs)} Éclairs décomptés. Il lui en reste {eclairs(fait.soldeApres)}.
          </div>
          <div style={{ fontSize: 14, color: BRAND.grey }}>Client suivant : scanne sa carte avec l’appareil photo.</div>
          <button
            type="button"
            style={boutonSecondaire}
            onClick={() => {
              setFait(null);
              setCle(nouvelleCle());
              void lire();
            }}
          >
            Donner autre chose à {fait.client}
          </button>
        </section>
      ) : lue ? (
        <>
          <section style={{ ...styleCarte, gap: 6 }}>
            <div style={{ fontSize: 13, color: BRAND.grey, letterSpacing: 1 }}>Carte {lue.code}</div>
            <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.1 }}>{lue.client}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 20, fontWeight: 800, color: BRAND.orangeDark }}>
              <Zap size={20} fill={BRAND.orange} color={BRAND.orange} /> {eclairs(lue.disponible)} Éclairs disponibles
            </div>
            {lue.enCours ? (
              <div style={{ fontSize: 13, color: BRAND.grey }}>
                {eclairs(lue.enCours.eclairs)} mis de côté pour sa récompense en cours
              </div>
            ) : null}
            {lue.eclairs < 0 ? (
              // Audit Codex du 16/12/2026 : une remise défaite dans Flaix après une dépense.
              <div style={{ fontSize: 13, color: BRAND.grey }}>
                Une commande annulée dans Flaix : {eclairs(-lue.eclairs)} Éclairs à rattraper avant de pouvoir en utiliser.
              </div>
            ) : null}
          </section>

          {lue.enCours ? (
            <button
              type="button"
              onClick={() => setRecompenseOuverte(true)}
              style={{
                ...styleCarte,
                border: `2px solid ${BRAND.orange}`,
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <Gift size={30} color={BRAND.orange} style={{ flexShrink: 0 }} />
              <span style={{ display: 'grid', gap: 2 }}>
                <span style={{ fontSize: 17, fontWeight: 800 }}>Il a demandé : {lue.enCours.produitNom}</span>
                <span style={{ fontSize: 14, color: BRAND.inkSoft }}>Touche pour la remettre ou la refuser</span>
              </span>
            </button>
          ) : null}

          {!lue.programmeOuvert ? (
            <Erreur>Le programme VOLT de ce lieu est fermé : rien à décompter.</Erreur>
          ) : !lue.peutDecompter ? (
            <div
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
                background: BRAND.orangeTint,
                borderRadius: 14,
                padding: 14,
                color: BRAND.orangeDark,
                fontSize: 14.5,
                fontWeight: 600,
              }}
            >
              <Lock size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              Carte tapée à la main : on voit ses Éclairs, mais pour décompter il faut scanner le QR de sa carte dans l’app.
            </div>
          ) : null}

          {lue.paliers.length > 0 ? (
            <section style={{ display: 'grid', gap: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: BRAND.inkSoft }}>
                {lue.peutDecompter ? 'Touche « Remettre » sous ce qu’il prend :' : 'Ce qu’il peut prendre :'}
              </div>
              {lue.paliers.map((p) => (
                <div key={p.eclairs} style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: p.accessible ? BRAND.ink : BRAND.grey }}>
                    {p.accessible ? <Zap size={15} fill={BRAND.orange} color={BRAND.orange} /> : <Lock size={14} />}
                    <b>{eclairs(p.eclairs)}</b> · {p.nom}
                    {!p.accessible ? <span style={{ marginLeft: 'auto', fontSize: 13 }}>il manque {eclairs(p.eclairs - lue.disponible)}</span> : null}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                    {p.produits.map((pr) => {
                      const couleur = p.couleur ?? BRAND.orange;
                      const actif = p.accessible && lue.peutDecompter && lue.programmeOuvert;
                      return (
                        <div
                          key={pr.id}
                          style={{
                            background: couleur,
                            opacity: p.accessible ? 1 : 0.45,
                            borderRadius: 18,
                            padding: 12,
                            display: 'grid',
                            gap: 10,
                            color: '#fff',
                          }}
                        >
                          <div style={{ fontSize: 16, fontWeight: 800, minHeight: 40 }}>{pr.nom}</div>
                          {actif ? (
                            <button
                              type="button"
                              disabled={envoi !== null}
                              onClick={() => void remettre(pr.id)}
                              aria-label={`Remettre ${pr.nom} pour ${p.eclairs} Éclairs`}
                              style={{
                                border: 'none',
                                borderRadius: 999,
                                background: '#fff',
                                color: couleur,
                                padding: '11px 0',
                                fontSize: 15,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {envoi === pr.id ? 'Un instant…' : 'Remettre'}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          ) : lue.programmeOuvert ? (
            <div style={{ color: BRAND.grey, fontSize: 15 }}>Le club n’a pas encore de récompenses ici.</div>
          ) : null}

          {lue.prochain && !lue.paliers.some((p) => p.accessible) ? (
            <div style={{ color: BRAND.grey, fontSize: 14.5 }}>
              Plus que {eclairs(lue.prochain.manque)} Éclairs pour « {lue.prochain.nom} ».
            </div>
          ) : null}
        </>
      ) : null}

      {!chargement && !lue && !fait ? (
        <button type="button" style={boutonPrincipal} onClick={() => void lire()}>
          Réessayer
        </button>
      ) : null}
    </CadreComptoir>
  );
}
