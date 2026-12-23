'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  ChevronRight,
  Building2,
  Lock,
  CalendarDays,
  Palette,
  Store,
  CreditCard,
  Receipt,
  Contact,
  Megaphone,
  Users,
  Star,
  type LucideIcon,
} from 'lucide-react';
import {
  apiGetOrgStats,
  getStoredUser,
  getOrgId,
  OPERATOR_URL,
  getOrgName,
  type OrgStatsOverview,
  type OrgEventStat,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { libelleStatut } from '@/lib/statut-evenement';
import { avecFlaix, depuisLe } from '@/lib/ventes-flaix';
import { CarteLien, Grille, TitreSection } from '@/components/ui';
import { useNouveauxAvis } from '@/components/pastille-avis';
import { phraseNouveaux } from '@/lib/avis-nouveaux';

// ─── Formatting helpers ─────────────────────────────────────────────────────────

const EUR = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
});

/** Integer cents → "1 234,56 €". */
function euros(cents: number): string {
  return EUR.format((cents ?? 0) / 100);
}

const INT = new Intl.NumberFormat('fr-FR');

/** Detect the backend's MANAGE_ROLES 403 (revenue is manager-only). */
function isAccessDenied(message: string): boolean {
  return /access denied/i.test(message);
}

// ─── Event status badge (matches the events list palette) ───────────────────────

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  ACTIVE: { bg: '#d1fae5', color: '#065f46' },
  PUBLISHED: { bg: '#d1fae5', color: '#065f46' },
  DRAFT: { bg: BRAND.bgSubtle, color: BRAND.inkSoft },
  PAUSED: { bg: '#fef3c7', color: '#92400e' },
  ENDED: { bg: BRAND.border, color: BRAND.grey },
  COMPLETED: { bg: BRAND.border, color: BRAND.grey },
  CANCELLED: { bg: '#fee2e2', color: '#991b1b' },
};

// ─── KPI card ───────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      style={{
        background: accent ? BRAND.orangeTint : BRAND.surface,
        border: `1px solid ${accent ? BRAND.orangeSoft : BRAND.border}`,
        borderRadius: BRAND.radius.card,
        padding: '18px 20px',
        minWidth: 0,
        boxShadow: accent ? 'none' : BRAND.shadowCard,
      }}
    >
      <div
        style={{
          fontSize: 11.5,
          fontWeight: 600,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          color: accent ? BRAND.orange : BRAND.grey,
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 27, fontWeight: 600, color: accent ? BRAND.orange : BRAND.ink, lineHeight: 1.1, letterSpacing: -0.4 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 12, color: BRAND.grey, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────────

/**
 * Le sous-titre de la vignette CA HT.
 *
 * Un seul taux : on l'annonce. Plusieurs : on les liste sans montants — trois
 * chiffres ne tiennent pas dans une vignette, et une moyenne (« TVA 13 % »)
 * ferait croire à un taux qui n'existe pas. Le détail est en Comptabilité.
 */
function sousTitreTva(revenue: { vatBreakdown: { label: string }[]; caTtcCents: number }): string {
  const taux = revenue.vatBreakdown.map((t) => t.label);
  if (taux.length === 0) return `TTC ${euros(revenue.caTtcCents)}`;
  return `TVA ${taux.join(' · ')} · TTC ${euros(revenue.caTtcCents)}`;
}

export default function DashboardPage() {
  const [userName, setUserName] = useState('');
  const [orgId, setOrgId] = useState('');
  const [orgName, setOrgName] = useState('');

  const [stats, setStats] = useState<OrgStatsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    if (user) setUserName(user.displayName ?? user.email);
    setOrgId(getOrgId());
    setOrgName(getOrgName());
  }, []);

  const load = useCallback(async () => {
    const id = getOrgId();
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setDenied(false);
    try {
      const data = await apiGetOrgStats(id);
      setStats(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur de chargement';
      if (isAccessDenied(msg)) setDenied(true);
      else setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const now = Date.now();
  const nouveauxAvis = useNouveauxAvis(orgId);

  return (
    <div style={{ padding: '30px 36px 56px', maxWidth: 1280, fontFamily: BRAND.font }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: BRAND.fontDisplay,
              fontSize: 30,
              fontWeight: 800,
              color: BRAND.ink,
              margin: 0,
              letterSpacing: -0.6,
            }}
          >
            Bonjour{userName ? `, ${userName}` : ''}
          </h1>
          {orgName && (
            <p style={{ color: BRAND.grey, marginTop: 6, fontSize: 14 }}>
              Organisation active : <strong style={{ color: BRAND.inkSoft }}>{orgName}</strong>
            </p>
          )}
        </div>
        <button
          onClick={() => void load()}
          disabled={loading}
          onMouseEnter={(e) => {
            if (!loading) e.currentTarget.style.borderColor = BRAND.orange;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = BRAND.border;
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            background: BRAND.surface,
            color: BRAND.inkSoft,
            border: `1px solid ${BRAND.border}`,
            borderRadius: BRAND.radius.control,
            padding: '8px 14px',
            fontWeight: 600,
            fontSize: 13,
            cursor: loading ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
            transition: 'border-color 0.15s ease',
            whiteSpace: 'nowrap',
          }}
        >
          <RefreshCw size={15} strokeWidth={2} style={{ opacity: loading ? 0.5 : 1 }} />
          {loading ? 'Chargement…' : 'Rafraîchir'}
        </button>
      </div>

      {/*
        LES NOUVEAUX AVIS, EN TÊTE DU TABLEAU DE BORD (Rémi, 23/12/2026 : « sur
        leur dashboard à eux, pour qu'ils puissent le voir »). Visible seulement
        s'il y en a ; disparaît dès que la page des avis est ouverte.
      */}
      {nouveauxAvis > 0 && (
        <Link
          href="/avis"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            background: BRAND.orangeTint,
            border: `1px solid ${BRAND.orange}`,
            borderRadius: BRAND.radius.card,
            padding: '14px 18px',
            marginBottom: 24,
            textDecoration: 'none',
            color: BRAND.ink,
          }}
        >
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: BRAND.orange,
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Star size={20} strokeWidth={2.2} />
          </span>
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontFamily: BRAND.fontDisplay, fontWeight: 800, fontSize: 16 }}>
              {phraseNouveaux(nouveauxAvis)}
            </span>
            <span style={{ display: 'block', fontSize: 13, color: BRAND.grey, marginTop: 2 }}>
              Tes clients ont noté leur commande. Va voir ce qu’ils en disent.
            </span>
          </span>
          <span style={{ fontWeight: 700, fontSize: 13.5, color: BRAND.orange, whiteSpace: 'nowrap' }}>
            Voir les avis →
          </span>
        </Link>
      )}

      {/* ── No org selected ── */}
      {!orgId && !loading && (
        <InfoCard
          icon={Building2}
          title="Aucune organisation sélectionnée"
          text="Reconnectez-vous pour choisir une organisation de travail."
        />
      )}

      {/* ── Access denied (operators / marketing) ── */}
      {denied && (
        <InfoCard
          icon={Lock}
          title="Statistiques réservées aux managers"
          text="Le chiffre d'affaires et les indicateurs de l'organisation sont accessibles aux rôles Administrateur d'organisation et Manager. Utilisez le menu latéral pour accéder aux sections autorisées."
        />
      )}

      {/* ── Error ── */}
      {error && (
        <div
          style={{
            background: '#fee2e2',
            border: '1px solid #fca5a5',
            color: '#b91c1c',
            padding: '12px 16px',
            borderRadius: 10,
            fontSize: 14,
            marginBottom: 20,
          }}
        >
          {error}
        </div>
      )}

      {/* ── Loading skeleton ── */}
      {loading && !stats && (
        <div style={{ color: BRAND.grey, fontSize: 14 }}>Chargement des statistiques…</div>
      )}

      {/* ── Stats ── */}
      {stats && !denied && (() => {
        // BreakEat ET Flaix (14/12/2026, Rémi : « tout est à 0 » là où Flaix
        // encaisse). Sans vente Flaix, les chiffres restent ceux d'avant.
        const c = avecFlaix(stats, stats.flaix);
        return (
        <>
          {/* KPI grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 14,
              marginBottom: c.flaix ? 10 : 28,
            }}
          >
            <KpiCard
              label="Chiffre d'affaires HT"
              value={euros(c.caHtCents)}
              sub={
                c.flaix
                  ? `dont ${euros(c.flaix.caHtCents)} via Flaix` +
                    (c.flaix.commandesSansHt > 0 ? ` · HT inconnu pour ${INT.format(c.flaix.commandesSansHt)}` : '')
                  : sousTitreTva(stats.revenue)
              }
              accent
            />
            <KpiCard
              label="CA TTC"
              value={euros(c.caTtcCents)}
              sub={c.flaix ? `dont ${euros(c.flaix.caTtcCents)} via Flaix` : 'Encaissé (paiements réussis)'}
            />
            <KpiCard
              label="Commandes"
              value={INT.format(c.commandes)}
              sub={c.flaix ? `dont ${INT.format(c.flaix.commandes)} via Flaix` : 'Payées et confirmées'}
            />
            <KpiCard
              label="Panier moyen TTC"
              value={euros(c.panierTtcCents)}
              sub={`HT ${euros(c.panierHtCents)}`}
            />
            <KpiCard
              label="Événements"
              value={INT.format(stats.eventsCount)}
              sub={`${stats.activeEventsCount} en cours`}
            />
          </div>
          {c.flaix && (
            <p style={{ fontSize: 12, color: BRAND.grey, margin: '0 0 28px' }}>
              Commandes Flaix remises comptées {depuisLe(c.flaix.depuis)}.
            </p>
          )}

          {/* Per-event breakdown */}
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: BRAND.orange, margin: 0 }}>
              Performance par événement
            </h2>
            <Link href="/events" style={{ fontSize: 13, fontWeight: 600, color: BRAND.orange, textDecoration: 'none' }}>
              Gérer les événements →
            </Link>
          </div>

          {stats.events.length === 0 ? (
            <InfoCard
              icon={CalendarDays}
              title="Aucun événement"
              text="Créez un premier événement pour commencer à suivre vos ventes."
              cta={{ href: '/events', label: 'Créer un événement →' }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats.events.map((ev) => (
                <EventRow key={ev.id} ev={ev} active={isActive(ev, now)} />
              ))}
            </div>
          )}
        </>
        );
      })()}

      {/*
        OÙ ALLER MAINTENANT.

        Le menu latéral mène déjà partout, mais un menu se lit mot à mot. Une
        grille de cartes se parcourt d'un regard, et chaque carte DIT ce qu'on
        va y faire — ce qu'un libellé de menu ne dira jamais. C'est la
        différence entre savoir où cliquer et savoir pourquoi.

        Le poste opérateur, lui, ouvre dans un onglet à part : il vit sur une
        tablette au comptoir, pas dans cet écran.
      */}
      <TitreSection>Mon lieu</TitreSection>
      <Grille>
        <CarteLien
          href="/organizations"
          icone={Building2}
          titre="Mon lieu"
          description="L'adresse, le fuseau, la photo, le plan des buvettes et le relais Flaix."
          etat={orgName || 'À configurer'}
        />
        <CarteLien
          href="/events"
          icone={CalendarDays}
          titre="Événements"
          description="Créer un match, le rendre actif, et coller les liens de commande Flaix de la saison."
          etat={
            stats && stats.events.length > 0
              ? `${stats.events.length} événement${stats.events.length > 1 ? 's' : ''}`
              : 'Aucun événement'
          }
        />
        <CarteLien
          href="/appearance"
          icone={Palette}
          titre="Apparence de l'app"
          description="Ce que le client voit de ce lieu : couleurs, logo, raccourcis de l'accueil."
          etat="Vu par tes clients"
        />
      </Grille>

      <TitreSection>Vendre</TitreSection>
      <Grille>
        <CarteLien
          href="/suppliers"
          icone={Store}
          titre="Points de retrait"
          description="Les buvettes, leurs produits, leurs prix et leurs créneaux de retrait."
          etat="Produits & créneaux"
        />
        <CarteLien
          href="/encaissement"
          icone={CreditCard}
          titre="Encaissement"
          description="Le compte Stripe du club — c'est lui qui reçoit l'argent des commandes."
          etat="Compte bancaire"
        />
        <CarteLien
          href="/accounting"
          icone={Receipt}
          titre="Comptabilité"
          description="Chiffre d'affaires, TVA par taux, et l'export de tes ventes."
          etat="CA et TVA"
        />
      </Grille>

      <TitreSection>Mes clients</TitreSection>
      <Grille>
        <CarteLien
          href="/clients"
          icone={Contact}
          titre="Mes clients"
          description="Qui commande, à quelle fréquence, et ce qu'ils consomment."
          etat="Fichier client"
        />
        <CarteLien
          href="/campaigns"
          icone={Megaphone}
          titre="Campagnes & push"
          description="Envoyer un message à tes clients — avant un match, ou après."
          etat="Notifications"
        />
        <CarteLien
          href="/team"
          icone={Users}
          titre="Équipe"
          description="Les comptes de tes équipiers, et la buvette que chacun tient."
          etat="Accès du personnel"
        />
      </Grille>

      <div style={{ marginTop: 34, padding: '18px 0', borderTop: `1px solid ${BRAND.border}` }}>
        <div style={{ fontSize: 12.5, color: BRAND.grey }}>
          Le comptoir se tient ailleurs —{' '}
          <a
            href={OPERATOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: BRAND.orange, fontWeight: 700 }}
          >
            ouvrir le poste opérateur
          </a>
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────────

function isActive(ev: OrgEventStat, now: number): boolean {
  return new Date(ev.startAt).getTime() <= now && new Date(ev.endAt).getTime() >= now;
}

function EventRow({ ev, active }: { ev: OrgEventStat; active: boolean }) {
  const st = STATUS_STYLE[ev.status] ?? { bg: BRAND.bgSubtle, color: BRAND.inkSoft };
  return (
    // Vers les CHIFFRES de l'événement, pas sa configuration : c'est ce que
    // promet une ligne de « Performance par événement ».
    <Link href={`/events/${ev.id}#statistiques`} style={{ textDecoration: 'none' }}>
      <div
        style={{
          background: BRAND.surface,
          borderRadius: 14,
          padding: '14px 18px',
          border: `1px solid ${active ? BRAND.orangeSoft : BRAND.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          cursor: 'pointer',
          boxShadow: BRAND.shadowCard,
          transition: 'box-shadow 0.15s ease, transform 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = BRAND.shadowSoft;
          e.currentTarget.style.transform = 'translateY(-1px)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = BRAND.shadowCard;
          e.currentTarget.style.transform = 'translateY(0)';
        }}
      >
        {/* Name + meta */}
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                fontWeight: 700,
                fontSize: 15,
                color: BRAND.ink,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {ev.name}
            </span>
            {active && (
              <span
                style={{
                  background: BRAND.orange,
                  color: '#fff',
                  borderRadius: 999,
                  padding: '2px 9px',
                  fontSize: 11,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                ● En cours
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: BRAND.grey, marginTop: 3 }}>
            {new Date(ev.startAt).toLocaleDateString('fr-FR')} → {new Date(ev.endAt).toLocaleDateString('fr-FR')}
          </div>
        </div>

        {/* Mini stats */}
        {/* BreakEat et Flaix ensemble (14/12/2026). */}
        <Metric label="CA HT" value={euros(ev.caHtCents + (ev.flaix?.caHtCents ?? 0))} strong />
        <Metric label="CA TTC" value={euros(ev.caTtcCents + (ev.flaix?.caTtcCents ?? 0))} />
        <Metric label="Cmd." value={INT.format(ev.ordersCount + (ev.flaix?.commandes ?? 0))} />

        {/* Status */}
        <span
          style={{
            background: st.bg,
            color: st.color,
            borderRadius: 999,
            padding: '3px 12px',
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          {libelleStatut(ev.status)}
        </span>
        <ChevronRight size={18} strokeWidth={2} color={BRAND.grey} style={{ flexShrink: 0 }} />
      </div>
    </Link>
  );
}

function Metric({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ textAlign: 'right', minWidth: 84 }}>
      <div style={{ fontSize: 11, color: BRAND.grey, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: strong ? 700 : 600, color: strong ? BRAND.orange : BRAND.ink }}>
        {value}
      </div>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  title,
  text,
  cta,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  cta?: { href: string; label: string };
}) {
  return (
    <div
      style={{
        background: BRAND.surface,
        borderRadius: BRAND.radius.card,
        padding: 32,
        textAlign: 'center',
        color: BRAND.grey,
        border: `1px solid ${BRAND.border}`,
        marginBottom: 20,
        boxShadow: BRAND.shadowCard,
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 15,
          background: BRAND.bgSubtle,
          color: BRAND.inkSoft,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        <Icon size={24} strokeWidth={1.75} />
      </div>
      <div style={{ fontWeight: 700, fontSize: 16, color: BRAND.ink }}>{title}</div>
      <div style={{ fontSize: 13, marginTop: 6, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>
        {text}
      </div>
      {cta && (
        <Link
          href={cta.href}
          style={{
            display: 'inline-block',
            marginTop: 16,
            background: BRAND.orange,
            color: '#fff',
            borderRadius: 8,
            padding: '9px 18px',
            fontWeight: 600,
            fontSize: 13,
            textDecoration: 'none',
          }}
        >
          {cta.label}
        </Link>
      )}
    </div>
  );
}
