'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  Star,
  UserCircle,
  Users,
} from 'lucide-react';
import { apiGetKpis, apiGetToutesLesNotes, apiListOrganizations } from '@/lib/api/backoffice-client';
import { compterNouveaux, lireVuJusquAu } from '@/lib/avis';
import { BRAND } from '@break-eat/brand';
import { PurgeDemo } from '@/components/purge-demo';
import {
  Carte,
  CarteLien,
  Grille,
  Kpi,
  Page,
  PageHeader,
  TitreSection,
} from '@/components/ui';

/**
 * LA VUE D'ENSEMBLE — et le point d'entrée vers tout le reste.
 *
 * Deux choses sur un seul écran, et c'est voulu :
 *
 *  1. LES CHIFFRES de la plateforme. Ils répondent à « où en est-on ? » ;
 *  2. LES DESTINATIONS, groupées par question. Elles répondent à « où vais-je
 *     pour faire ça ? ».
 *
 * Le menu latéral sait déjà y mener, mais un menu se lit mot à mot. Une grille
 * de cartes se parcourt d'un regard, et chaque carte dit son ÉTAT — « 3 clubs »,
 * « 12 comptes » — ce qu'un menu ne dira jamais. C'est la différence entre
 * savoir où cliquer et savoir ce qu'on va y trouver.
 */
export default function OverviewPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['backoffice-kpis'],
    queryFn: apiGetKpis,
  });

  // Le détail par club sert la carte « Organisations » : un nombre vu d'ici
  // évite d'ouvrir l'écran pour savoir s'il y a quelque chose dedans.
  const { data: clubs } = useQuery({
    queryKey: ['backoffice-orgs-resume'],
    queryFn: apiListOrganizations,
  });

  // LES NOUVEAUX AVIS, VUS D'ICI (27/11/2026, Rémi) : savoir s'il y en a sans
  // ouvrir la page. « Nouveau » = arrivé depuis la dernière visite de « Avis
  // clients » (souvenir du navigateur, voir `lib/avis.ts`).
  const { data: avis } = useQuery({
    queryKey: ['backoffice-avis'],
    queryFn: apiGetToutesLesNotes,
  });
  const [vuJusquAu, setVuJusquAu] = useState<string | null>(null);
  useEffect(() => setVuJusquAu(lireVuJusquAu()), []);
  const nbAvis = avis?.notes.length ?? 0;
  const nbNouveaux = compterNouveaux(avis?.notes ?? [], vuJusquAu);

  const tauxCollectes = data?.revenue.vatBreakdown?.map((t) => t.label) ?? [];
  // Les ventes Flaix comptent dans le CA (08/12/2026, Rémi : « ce sont la même
  // société », ADR-0026) ; leur part est dite sous chaque chiffre.
  const flaix = data?.flaix && data.flaix.commandes > 0 ? data.flaix : null;

  const nbClubs = clubs?.length ?? data?.organizationsCount ?? 0;
  const nbEvenements = clubs?.reduce((t, c) => t + (c._count?.events ?? 0), 0) ?? 0;
  const nbGroupes = clubs?.reduce((t, c) => t + (c._count?.groups ?? 0), 0) ?? 0;

  return (
    <Page>
      <PageHeader
        titre="Vue d'ensemble"
        sous="Les chiffres de toute la plateforme, et l'accès à chaque réglage."
      />

      {/* Au-dessus des chiffres : c'est la démonstration qui les fausse. */}
      <PurgeDemo />

      {isLoading ? <Muet>Chargement des indicateurs…</Muet> : null}
      {isError ? (
        <Carte style={{ borderColor: BRAND.dangerBg, background: BRAND.dangerBg }}>
          <span style={{ color: BRAND.danger, fontSize: 13.5 }}>
            {error instanceof Error ? error.message : 'Impossible de charger les indicateurs.'}
          </span>
        </Carte>
      ) : null}

      {data ? (
        <>
          <TitreSection>Chiffre d&apos;affaires</TitreSection>
          <Grille min={230}>
            <Kpi
              libelle="CA total TTC"
              valeur={formatEuros(data.revenue.caTtcCents)}
              accent
              indice={flaix ? `dont Flaix ${formatEuros(flaix.caTtcCents)}` : undefined}
            />
            <Kpi
              libelle="CA total HT"
              valeur={formatEuros(data.revenue.caHtCents)}
              indice={
                flaix && flaix.commandesSansHt > 0
                  ? `dont Flaix ${formatEuros(flaix.caHtCents)} · ${flaix.commandesSansHt} sans TVA détaillée`
                  : flaix
                    ? `dont Flaix ${formatEuros(flaix.caHtCents)}`
                    : tauxCollectes.length > 0
                      ? `TVA ${tauxCollectes.join(' · ')}`
                      : 'TVA par taux de produit'
              }
            />
            <Kpi
              libelle="Commandes"
              valeur={data.ordersCount.toLocaleString('fr-FR')}
              indice={flaix ? `dont ${flaix.commandes.toLocaleString('fr-FR')} Flaix` : undefined}
            />
          </Grille>

          <TitreSection>Panier moyen</TitreSection>
          <Grille min={230}>
            <Kpi libelle="Panier moyen TTC" valeur={formatEuros(data.averageBasket.ttcCents)} />
            <Kpi libelle="Panier moyen HT" valeur={formatEuros(data.averageBasket.htCents)} />
            <Kpi
              libelle="Clients"
              valeur={(data.clientsCount ?? data.accountsCount).toLocaleString('fr-FR')}
              indice="actifs · inscrits ou ayant commandé depuis les stores (21/11/2026)"
            />
          </Grille>
        </>
      ) : null}

      {/* ── Les destinations, rangées par question ───────────────────── */}

      <TitreSection>Clubs</TitreSection>
      <Grille>
        <CarteLien
          href="/organizations"
          icone={Building2}
          titre="Organisations"
          description="Créer un lieu et l'accès de son responsable. La programmation se fait dans le tableau de bord du lieu."
          etat={`${nbClubs} club${nbClubs > 1 ? 's' : ''} · ${nbEvenements} événement${nbEvenements > 1 ? 's' : ''}`}
        />
        <CarteLien
          href="/avis"
          icone={Star}
          titre="Avis clients"
          description="Toutes les notes et tous les commentaires, BreakEat et Flaix, les plus récents en haut."
          etat={
            nbNouveaux > 0
              ? `${nbNouveaux} nouvel${nbNouveaux > 1 ? 's' : ''} avis`
              : `${nbAvis} avis · rien de nouveau`
          }
        />
      </Grille>

      <TitreSection>Personnes</TitreSection>
      <Grille>
        <CarteLien
          href="/users"
          icone={UserCircle}
          titre="Utilisateurs"
          description="Tous les comptes de la plateforme, leurs rôles, et les comptes archivés."
          etat={`${(data?.accountsCount ?? 0).toLocaleString('fr-FR')} compte${(data?.accountsCount ?? 0) > 1 ? 's' : ''}`}
        />
        <CarteLien
          href="/groups"
          icone={Users}
          titre="Groupes & accès"
          description="Qui a le droit de voir un événement privé — par groupe, ou par domaine d'adresse."
          etat={`${nbGroupes} groupe${nbGroupes > 1 ? 's' : ''}`}
        />
      </Grille>

      <TitreSection>Communication</TitreSection>
      <Grille>
        <CarteLien
          href="/notifications"
          icone={Bell}
          titre="Notifications"
          description="Programmer un message pour les clients d'un événement, et suivre ce qui est parti."
          etat="Envois programmés"
        />
      </Grille>
    </Page>
  );
}

function Muet({ children }: { children: React.ReactNode }) {
  return <p style={{ color: BRAND.grey, fontSize: 13.5, margin: '14px 0' }}>{children}</p>;
}

function formatEuros(cents: number): string {
  return (cents / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  });
}
