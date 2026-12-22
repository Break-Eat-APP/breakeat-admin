'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiGetToutesLesNotes } from '@/lib/api/backoffice-client';
import { compterNouveaux, EVENEMENT_AVIS_VUS, lireVuJusquAu, texteDePastille } from '@/lib/avis';

/** Relecture des avis pour la pastille : toutes les deux minutes, et au retour sur l'onglet. */
const RELECTURE_MS = 120_000;

/**
 * LA PASTILLE « AVIS CLIENTS » DU MENU (22/12/2026, Rémi).
 *
 * Le nombre d'avis arrivés depuis la dernière visite de la page des avis —
 * les mêmes que la page marque « Nouveau » (`lib/avis.ts`). Ouvrir la page
 * les retient comme vus : la pastille disparaît. Le souvenir vit dans le
 * navigateur ; un navigateur qui n'a jamais ouvert la page n'affiche rien.
 */
export function useNouveauxAvis(actif: boolean): number {
  const [vuJusquAu, setVuJusquAu] = useState<string | null>(null);
  useEffect(() => {
    const relire = () => setVuJusquAu(lireVuJusquAu());
    relire();
    window.addEventListener(EVENEMENT_AVIS_VUS, relire);
    window.addEventListener('storage', relire);
    return () => {
      window.removeEventListener(EVENEMENT_AVIS_VUS, relire);
      window.removeEventListener('storage', relire);
    };
  }, []);
  const { data } = useQuery({
    queryKey: ['backoffice', 'avis', 'pastille'],
    queryFn: apiGetToutesLesNotes,
    refetchInterval: RELECTURE_MS,
    refetchOnWindowFocus: true,
    // Pas avant que la session super admin soit confirmée par le menu.
    enabled: actif,
  });
  return compterNouveaux(data?.notes ?? [], vuJusquAu);
}

export function PastilleAvis({ nombre, surFondOrange }: { nombre: number; surFondOrange: boolean }) {
  const texte = texteDePastille(nombre);
  if (!texte) return null;
  return (
    <span
      aria-label={`${nombre} nouvel${nombre > 1 ? 's' : ''} avis`}
      style={{
        marginLeft: 'auto',
        minWidth: 20,
        height: 20,
        padding: '0 6px',
        borderRadius: 999,
        background: surFondOrange ? '#fff' : '#E5341D',
        color: surFondOrange ? '#E5341D' : '#fff',
        fontSize: 11.5,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
      }}
    >
      {texte}
    </span>
  );
}
