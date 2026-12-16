'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  apiComptoirs,
  apiFermerAppairage,
  apiOuvrirAppairage,
  apiRetirerComptoir,
  type ComptoirsRewards,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { cheminQr, matriceQr } from '@/lib/qr';
import { Bouton, Carte, TitreCarte } from '@/components/ui';
import { Bandeau } from '@/components/rewards/bandeau';

/**
 * LES TÉLÉPHONES DU COMPTOIR (16/12/2026, Rémi, ADR-0030).
 *
 * Les équipes des buvettes travaillent dans Flaix, sans compte BreakEat. Ici,
 * le club affiche un QR « comptoir » (valable 30 minutes) ; le téléphone de la
 * buvette le scanne avec son appareil photo, se donne un nom, et valide
 * ensuite les Éclairs d'un toucher. Le club voit chaque téléphone autorisé et
 * peut le retirer à tout moment.
 */

function QrSvg({ valeur, taille }: { valeur: string; taille: number }) {
  const { chemin, cote } = useMemo(() => {
    const m = matriceQr(valeur);
    return { chemin: cheminQr(m, 2), cote: m.length + 4 };
  }, [valeur]);
  return (
    <svg width={taille} height={taille} viewBox={`0 0 ${cote} ${cote}`} role="img" aria-label="QR comptoir" shapeRendering="crispEdges">
      <rect width={cote} height={cote} fill="#fff" />
      <path d={chemin} fill="#000" />
    </svg>
  );
}

function depuis(iso: string | null): string {
  if (!iso) return 'jamais utilisé';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 2) return 'utilisé à l’instant';
  if (min < 60) return `utilisé il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `utilisé il y a ${h} h`;
  return `utilisé le ${new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
}

export function TelephonesComptoir({ orgId, venueId }: { orgId: string; venueId: string }) {
  const [etat, setEtat] = useState<ComptoirsRewards | null>(null);
  const [qr, setQr] = useState<{ url: string; expireLe: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [copie, setCopie] = useState(false);

  const charger = useCallback(async () => {
    try {
      setEtat(await apiComptoirs(orgId, venueId));
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Lecture impossible.');
    }
  }, [orgId, venueId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  // QR affiché : la liste se relit toutes les 4 secondes, le téléphone apparaît dès qu'il est autorisé.
  useEffect(() => {
    if (!qr) return undefined;
    const t = setInterval(() => {
      if (new Date(qr.expireLe).getTime() <= Date.now()) setQr(null);
      void charger();
    }, 4000);
    return () => clearInterval(t);
  }, [qr, charger]);

  const afficher = async () => {
    setEnvoi(true);
    setErreur('');
    try {
      setQr(await apiOuvrirAppairage(orgId, venueId));
      setCopie(false);
      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Impossible d’afficher le QR.');
    } finally {
      setEnvoi(false);
    }
  };

  const masquer = async () => {
    setEnvoi(true);
    try {
      setEtat(await apiFermerAppairage(orgId, venueId));
      setQr(null);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Impossible de masquer le QR.');
    } finally {
      setEnvoi(false);
    }
  };

  const retirer = async (id: string, nom: string) => {
    if (!window.confirm(`Retirer « ${nom} » ? Ce téléphone ne pourra plus valider les Éclairs.`)) return;
    setEnvoi(true);
    try {
      setEtat(await apiRetirerComptoir(orgId, venueId, id));
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Impossible de retirer ce téléphone.');
    } finally {
      setEnvoi(false);
    }
  };

  const heureFin = qr ? new Date(qr.expireLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <Carte>
      <TitreCarte
        titre="Les téléphones du comptoir"
        sous="Tes équipes valident les Éclairs sans compte BreakEat : un téléphone de la buvette, autorisé une fois, scanne la carte VOLT du client et décompte d’un toucher."
      />
      {erreur ? <Bandeau ton="danger">{erreur}</Bandeau> : null}

      {qr ? (
        <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ padding: 10, background: '#fff', border: `1px solid ${BRAND.border}`, borderRadius: 16 }}>
            <QrSvg valeur={qr.url} taille={210} />
          </div>
          <div style={{ display: 'grid', gap: 10, maxWidth: 360 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: BRAND.ink }}>Scanne ce QR avec l’appareil photo du téléphone de la buvette</div>
            <ol style={{ margin: 0, paddingLeft: 18, color: BRAND.inkSoft, fontSize: 13.5, lineHeight: 1.6 }}>
              <li>Une page s’ouvre : donne un nom au téléphone (« Buvette Nord »).</li>
              <li>Touche « Autoriser ce téléphone ». Il apparaît dans la liste ci-dessous.</li>
            </ol>
            <div style={{ color: BRAND.grey, fontSize: 12.5 }}>
              Valable jusqu’à {heureFin}, pour autant de téléphones que tu veux. Ne l’imprime pas : il donne accès aux Éclairs de tes
              clients.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Bouton
                variante="discret"
                onClick={() => {
                  void navigator.clipboard.writeText(qr.url).then(() => setCopie(true));
                }}
              >
                {copie ? 'Lien copié' : 'Copier le lien'}
              </Bouton>
              <Bouton variante="discret" disabled={envoi} onClick={() => void masquer()}>
                Masquer le QR
              </Bouton>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <Bouton disabled={envoi} onClick={() => void afficher()}>
            Autoriser un téléphone
          </Bouton>
          {etat?.appairageExpireLe ? (
            <div style={{ color: BRAND.grey, fontSize: 12.5, marginTop: 8 }}>
              Un QR comptoir affiché tout à l’heure vaut encore jusqu’à{' '}
              {new Date(etat.appairageExpireLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.{' '}
              <button
                type="button"
                onClick={() => void masquer()}
                style={{ border: 'none', background: 'none', padding: 0, color: BRAND.orangeDark, fontWeight: 600, cursor: 'pointer', fontSize: 12.5 }}
              >
                L’annuler
              </button>
            </div>
          ) : null}
        </div>
      )}

      <div style={{ display: 'grid', gap: 8, marginTop: 6 }}>
        {etat && etat.comptoirs.length === 0 ? (
          <div style={{ color: BRAND.grey, fontSize: 13.5 }}>Aucun téléphone autorisé pour l’instant.</div>
        ) : null}
        {etat?.comptoirs.map((c) => (
          <div
            key={c.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              border: `1px solid ${BRAND.border}`,
              borderRadius: 12,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: BRAND.ink, fontSize: 14 }}>{c.nom}</div>
              <div style={{ color: BRAND.grey, fontSize: 12.5 }}>
                Autorisé le {new Date(c.autoriseLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · {depuis(c.dernierUsageLe)}
              </div>
            </div>
            <Bouton variante="danger" disabled={envoi} onClick={() => void retirer(c.id, c.nom)}>
              Retirer
            </Bouton>
          </div>
        ))}
      </div>
    </Carte>
  );
}
