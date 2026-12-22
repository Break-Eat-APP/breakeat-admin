'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BRAND } from '@break-eat/brand';
import { apiLieuxDEssai, apiReglerLieuDEssai, type LieuDEssai } from '@/lib/api/backoffice-client';
import { dateLisible } from '@/lib/lieu-d-essai';

/**
 * LIEU RÉEL OU LIEU D'ESSAI (22/12/2026, Rémi).
 *
 * Ce qui se commande dans un lieu d'essai ne compte dans aucun chiffre :
 * chiffre d'affaires, commandes, clients, fréquentation — BreakEat comme
 * Flaix. Le jour où le lieu ouvre pour de vrai, « Passer en réel » note la
 * date : ses commandes de test restent dehors, les suivantes comptent.
 * Rien n'est effacé : tout se défait ici.
 */
export function LieuDEssaiCarte({ orgId }: { orgId: string }) {
  const qc = useQueryClient();
  const cle = ['backoffice', 'lieux-essai', orgId];
  const { data, isLoading, isError } = useQuery<LieuDEssai[]>({
    queryKey: cle,
    queryFn: () => apiLieuxDEssai(orgId),
  });
  const regler = useMutation({
    mutationFn: (r: { venueId: string; lieuDEssai: boolean; essaiJusquAu: string | null }) =>
      apiReglerLieuDEssai(r.venueId, { lieuDEssai: r.lieuDEssai, essaiJusquAu: r.essaiJusquAu }),
    onSuccess: () => qc.invalidateQueries({ queryKey: cle }),
  });

  return (
    <section style={carte}>
      <h2 style={titre}>Lieu réel ou lieu d’essai</h2>
      <p style={aide}>
        Les commandes d’un lieu d’essai ne comptent dans <strong>aucun chiffre</strong> : chiffre
        d’affaires, nombre de commandes, clients, fréquentation — BreakEat comme Flaix. Le jour où
        le lieu ouvre pour de vrai, passe-le en réel : ses commandes de test restent dehors, les
        suivantes comptent. Rien n’est effacé.
      </p>
      {isLoading && <p style={aide}>Chargement…</p>}
      {isError && <p style={{ ...aide, color: BRAND.danger }}>Impossible de lire le réglage. Réessaie dans un instant.</p>}
      {data?.length === 0 && <p style={aide}>Aucun lieu dans ce club.</p>}
      {data?.map((l) => (
        <Ligne key={l.venueId} lieu={l} occupe={regler.isPending} onRegler={(r) => regler.mutate({ venueId: l.venueId, ...r })} />
      ))}
      {regler.isError && (
        <p style={{ ...aide, color: BRAND.danger, marginTop: 12 }}>Le réglage n’a pas été enregistré. Réessaie.</p>
      )}
    </section>
  );
}

function Ligne({
  lieu,
  occupe,
  onRegler,
}: {
  lieu: LieuDEssai;
  occupe: boolean;
  onRegler: (r: { lieuDEssai: boolean; essaiJusquAu: string | null }) => void;
}) {
  const [date, setDate] = useState('');
  const [choisirDate, setChoisirDate] = useState(false);
  const etat: 'reel' | 'essai' | 'passe' = !lieu.lieuDEssai ? 'reel' : lieu.essaiJusquAu ? 'passe' : 'essai';

  return (
    <div style={ligne}>
      <div style={{ fontWeight: 700, color: BRAND.ink, marginBottom: 6 }}>{lieu.nom}</div>
      <div style={{ ...pastille, ...(etat === 'essai' ? pastilleEssai : pastilleReel) }}>
        {etat === 'reel' && 'Lieu réel — toutes ses commandes comptent'}
        {etat === 'essai' && 'Lieu d’essai — aucune de ses commandes ne compte'}
        {etat === 'passe' &&
          lieu.essaiJusquAu &&
          `Passé en réel le ${dateLisible(lieu.essaiJusquAu)} — les commandes d’avant ne comptent pas, les suivantes comptent`}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
        {etat === 'essai' && (
          <>
            <button
              type="button"
              disabled={occupe}
              style={bouton}
              onClick={() => {
                if (window.confirm(`Passer « ${lieu.nom} » en réel maintenant ? Ses commandes de test restent hors des chiffres.`)) {
                  onRegler({ lieuDEssai: true, essaiJusquAu: new Date().toISOString() });
                }
              }}
            >
              Passer en réel maintenant
            </button>
            <button type="button" disabled={occupe} style={boutonSecondaire} onClick={() => setChoisirDate((v) => !v)}>
              Passer en réel à une date…
            </button>
          </>
        )}
        {etat === 'passe' && (
          <>
            <button type="button" disabled={occupe} style={boutonSecondaire} onClick={() => setChoisirDate((v) => !v)}>
              Changer la date
            </button>
            <button
              type="button"
              disabled={occupe}
              style={boutonSecondaire}
              onClick={() => onRegler({ lieuDEssai: true, essaiJusquAu: null })}
            >
              Revenir en lieu d’essai
            </button>
          </>
        )}
        {etat === 'reel' && (
          <button
            type="button"
            disabled={occupe}
            style={boutonSecondaire}
            onClick={() => {
              if (window.confirm(`Marquer « ${lieu.nom} » comme lieu d’essai ? Aucune de ses commandes ne comptera plus dans les chiffres.`)) {
                onRegler({ lieuDEssai: true, essaiJusquAu: null });
              }
            }}
          >
            Marquer comme lieu d’essai
          </button>
        )}
      </div>

      {choisirDate && etat !== 'reel' && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
          <label style={{ fontSize: 13.5, color: BRAND.ink }}>
            Les commandes comptent à partir du{' '}
            <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} style={champ} />
          </label>
          <button
            type="button"
            disabled={occupe || !date}
            style={bouton}
            onClick={() => {
              onRegler({ lieuDEssai: true, essaiJusquAu: new Date(date).toISOString() });
              setChoisirDate(false);
            }}
          >
            Enregistrer
          </button>
        </div>
      )}

      {etat !== 'reel' && (
        <button
          type="button"
          disabled={occupe}
          style={lienDiscret}
          onClick={() => {
            if (
              window.confirm(
                `« ${lieu.nom} » n’a jamais été un lieu d’essai ? TOUTES ses commandes, celles de test comprises, compteront dans les chiffres.`,
              )
            ) {
              onRegler({ lieuDEssai: false, essaiJusquAu: null });
            }
          }}
        >
          Ce n’était pas un lieu d’essai
        </button>
      )}
    </div>
  );
}

const carte: React.CSSProperties = {
  background: '#fff',
  border: `1px solid ${BRAND.border}`,
  borderRadius: 16,
  padding: 24,
  marginTop: 20,
};
const titre: React.CSSProperties = { fontSize: 16, fontWeight: 700, color: BRAND.orange, margin: '0 0 12px' };
const aide: React.CSSProperties = { fontSize: 13.5, color: BRAND.grey, margin: '0 0 16px', lineHeight: 1.55, maxWidth: 660 };
const ligne: React.CSSProperties = { borderTop: `1px solid ${BRAND.border}`, paddingTop: 16, marginTop: 4 };
const pastille: React.CSSProperties = {
  display: 'inline-block',
  padding: '6px 12px',
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
};
const pastilleEssai: React.CSSProperties = { background: '#FFF1E8', color: '#B84300' };
const pastilleReel: React.CSSProperties = { background: '#E9F7EF', color: '#1E7B45' };
const bouton: React.CSSProperties = {
  background: BRAND.orange,
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '10px 16px',
  fontWeight: 600,
  fontSize: 13.5,
  cursor: 'pointer',
  fontFamily: 'inherit',
};
const boutonSecondaire: React.CSSProperties = {
  ...bouton,
  background: '#fff',
  color: BRAND.ink,
  border: `1.5px solid ${BRAND.border}`,
};
const champ: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 10,
  border: `1.5px solid ${BRAND.border}`,
  fontSize: 13.5,
  fontFamily: 'inherit',
  marginLeft: 6,
};
const lienDiscret: React.CSSProperties = {
  display: 'block',
  marginTop: 12,
  background: 'none',
  border: 'none',
  padding: 0,
  color: BRAND.grey,
  fontSize: 12.5,
  textDecoration: 'underline',
  cursor: 'pointer',
  fontFamily: 'inherit',
};
