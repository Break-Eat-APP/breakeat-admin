'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { BRAND } from '@/lib/brand';
import { apiGetOrgAvis } from '@/lib/api/admin-client';
import {
  EVENEMENT_AVIS_VUS,
  compterNouveaux,
  lireVuJusquAu,
  texteDePastille,
} from '@/lib/avis-nouveaux';

/**
 * Le nombre d'avis arrivés depuis la dernière visite de « Avis clients », pour
 * le lieu ouvert (23/12/2026). Relu toutes les 2 minutes ; s'éteint dès que la
 * page des avis est ouverte (événement, ou autre onglet par `storage`).
 * Un compte sans droit de lecture des avis reçoit un refus : la pastille reste
 * simplement éteinte.
 */
export function useNouveauxAvis(orgId: string | null | undefined): number {
  const [vu, setVu] = useState<string | null>(null);
  const [souvenirLu, setSouvenirLu] = useState(false);

  useEffect(() => {
    if (!orgId) return;
    const relire = () => {
      setVu(lireVuJusquAu(orgId));
      setSouvenirLu(true);
    };
    relire();
    window.addEventListener(EVENEMENT_AVIS_VUS, relire);
    window.addEventListener('storage', relire);
    return () => {
      window.removeEventListener(EVENEMENT_AVIS_VUS, relire);
      window.removeEventListener('storage', relire);
    };
  }, [orgId]);

  const { data } = useQuery({
    queryKey: ['console', 'avis', 'pastille', orgId],
    queryFn: () => apiGetOrgAvis(orgId as string),
    enabled: !!orgId,
    refetchInterval: 120_000,
    retry: false,
  });

  if (!data || !souvenirLu) return 0;
  return compterNouveaux(data.notes, vu);
}

/** La pastille rouge : rien à zéro. */
export function PastilleAvis({ nombre, surFond = false }: { nombre: number; surFond?: boolean }) {
  const texte = texteDePastille(nombre);
  if (!texte) return null;
  return (
    <span
      aria-label={`${nombre} nouvel${nombre > 1 ? 's' : ''} avis`}
      style={{
        marginLeft: 'auto',
        minWidth: 22,
        height: 22,
        padding: '0 7px',
        borderRadius: 11,
        background: surFond ? '#fff' : BRAND.danger,
        color: surFond ? BRAND.danger : '#fff',
        fontFamily: BRAND.font,
        fontSize: 12,
        fontWeight: 800,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: surFond ? 'none' : '0 0 0 3px rgba(220, 38, 38, 0.18)',
      }}
    >
      {texte}
    </span>
  );
}
