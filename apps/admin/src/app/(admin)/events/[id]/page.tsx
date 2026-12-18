'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Globe, Lock, Copy, Pencil } from 'lucide-react';
import {
  apiGetEvent,
  apiUpdateEventStatus,
  apiUpdateEvent,
  apiGetSuppliers,
  apiAttachSupplier,
  apiDetachSupplier,
  apiGetPickupPoints,
  apiCreatePickupPoint,
  apiDeletePickupPoint,
  apiGetVenues,
  apiGetSlots,
  apiCreateSlot,
  apiDeleteSlot,
  apiGetGroups,
  apiGetEventStats,
  type AdminEvent,
  type Supplier,
  type PickupPoint,
  type Slot,
  type Venue,
  type Group,
  type EventVisibility,
  type EventStats,
  type OperatorOrderStatus,
  getOrgId,
  operatorDashboardUrl,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { COULEURS_TON, etatCommandeFlaix, libelleStatut } from '@/lib/statut-evenement';
import { avecFlaix, depuisLe } from '@/lib/ventes-flaix';
import { RapportFlaix } from '@/components/rapport-flaix';
import { LiensCommandeFlaix } from '@/components/liens-commande-flaix';

// ─── Status config ────────────────────────────────────────────────────────────

const EVENT_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED', 'CANCELLED'];

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  ACTIVE:    { bg: '#d1fae5', color: '#065f46' },
  DRAFT:     { bg: BRAND.bgSubtle, color: BRAND.inkSoft },
  PAUSED:    { bg: '#fef3c7', color: '#92400e' },
  ENDED:     { bg: BRAND.border, color: BRAND.grey },
  CANCELLED: { bg: '#fee2e2', color: '#991b1b' },
};

// ─── Components ───────────────────────────────────────────────────────────────

function Card({ title, children, action, id }: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  /** Ancre : le tableau de bord ouvre la fiche directement sur les chiffres. */
  id?: string;
}) {
  return (
    <div id={id} style={{ scrollMarginTop: 16, background: BRAND.surface, borderRadius: 12, padding: 24, boxShadow: BRAND.shadowCard, border: `1px solid ${BRAND.border}`, marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ ...BRAND.sectionTitle, margin: 0 }}>{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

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

export default function EventDetailPage() {
  const params = useParams();
  const eventId = params.id as string;
  const orgId = getOrgId();

  const [event, setEvent] = useState<AdminEvent | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [orgSuppliers, setOrgSuppliers] = useState<Supplier[]>([]);
  const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Status change
  // Renommer — le nom se corrige en place, dans l'en-tête où on le lit.
  const [renommage, setRenommage] = useState(false);
  const [nouveauNom, setNouveauNom] = useState('');
  const [renommageEnCours, setRenommageEnCours] = useState(false);
  // Date et horaires — modifiables sur la fiche (demande de Rémi, 10/11).
  const [debutSaisi, setDebutSaisi] = useState<string | null>(null);
  const [finSaisie, setFinSaisie] = useState<string | null>(null);
  const [datesEnCours, setDatesEnCours] = useState(false);
  const [datesErreur, setDatesErreur] = useState('');
  const [datesOk, setDatesOk] = useState(false);
  const [renommageErreur, setRenommageErreur] = useState('');

  const [newStatus, setNewStatus] = useState('');
  const [changingStatus, setChangingStatus] = useState(false);

  // Attach supplier
  // Le point de retrait en cours d'activation / désactivation sur cet événement.
  const [basculeId, setBasculeId] = useState<string | null>(null);

  // Create supplier

  // Pickup point form
  const [ppName, setPpName] = useState('');
  const [ppSupplierId, setPpSupplierId] = useState('');
  const [creatingPp, setCreatingPp] = useState(false);
  const [ppError, setPpError] = useState('');

  // Slot form
  const [slotForm, setSlotForm] = useState({ startAt: '', endAt: '', capacity: '20', label: '' });
  const [creatingSlot, setCreatingSlot] = useState(false);
  const [slotError, setSlotError] = useState('');

  // Bulk slot generator
  const [bulkForm, setBulkForm] = useState({ start: '', count: '6', duration: '15', capacity: '20' });
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState('');

  // Branding form
  const [brandDesc, setBrandDesc] = useState('');
  const [brandLogo, setBrandLogo] = useState('');
  const [brandColor, setBrandColor] = useState('');
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandError, setBrandError] = useState('');
  const [brandSuccess, setBrandSuccess] = useState('');

  // Access & visibility (Phase 14.7)
  const [orgGroups, setOrgGroups] = useState<Group[]>([]);
  const [visibility, setVisibility] = useState<EventVisibility>('PUBLIC');
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(new Set());
  const [savingAccess, setSavingAccess] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [accessSuccess, setAccessSuccess] = useState('');

  // Stats (Phase 15) — fetched independently so a manager-only 403 (revenue is
  // gated to MANAGE_ROLES) degrades gracefully without breaking the rest of the page.
  const [stats, setStats] = useState<EventStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsDenied, setStatsDenied] = useState(false);
  const [statsError, setStatsError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ev, orgSups, pps, sls, grps] = await Promise.all([
        apiGetEvent(orgId, eventId),
        apiGetSuppliers(orgId),
        apiGetPickupPoints(orgId, { eventId }),
        apiGetSlots(eventId),
        apiGetGroups(orgId),
      ]);
      setEvent(ev);
      setNewStatus(ev.status);
      setBrandDesc(ev.description ?? '');
      setBrandLogo(ev.logoUrl ?? '');
      setBrandColor(ev.primaryColor ?? '');
      setOrgSuppliers(Array.isArray(orgSups) ? orgSups : []);
      setPickupPoints(Array.isArray(pps) ? pps : []);
      setSlots(Array.isArray(sls) ? sls : []);
      // Access & visibility — prefill from the single-event read.
      setOrgGroups(Array.isArray(grps) ? grps : []);
      setVisibility(ev.visibility ?? 'PUBLIC');
      setSelectedGroupIds(new Set((ev.groups ?? []).map((g) => g.groupId)));
      // Get suppliers attached to this event
      const evWithSuppliers = ev as AdminEvent & { eventSuppliers?: Array<{ supplier: Supplier }> };
      if (evWithSuppliers.eventSuppliers) {
        setSuppliers(evWithSuppliers.eventSuppliers.map((es) => es.supplier));
      }
      // Load venue info
      if (ev.venueId) {
        apiGetVenues(orgId).then((venues) => {
          const v = venues.find((x) => x.id === ev.venueId);
          setVenue(v ?? null);
        }).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [orgId, eventId]);

  useEffect(() => { void load(); }, [load]);

  /**
   * ARRIVÉ DU TABLEAU DE BORD : ON MONTRE LES CHIFFRES, PAS LA CONFIGURATION
   * (remarque de Rémi, 10/11). Un clic sur « Performance par événement »
   * ouvrait la fiche en haut — les réglages — et les statistiques restaient
   * sous la ligne de flottaison. Le lien porte `#statistiques` ; la fiche se
   * charge en deux temps, donc on défile une fois l'événement ET le lieu
   * connus (le lieu dit si les chiffres sont chez nous ou chez Flaix).
   */
  const [ancreFaite, setAncreFaite] = useState(false);
  useEffect(() => {
    if (ancreFaite || loading || !event) return;
    // Sans lieu rattaché, rien à attendre ; avec, on attend de le connaître.
    if (event.venueId && !venue) return;
    if (typeof window === 'undefined' || window.location.hash !== '#statistiques') return;
    setAncreFaite(true);
    requestAnimationFrame(() => {
      document.getElementById('statistiques')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [ancreFaite, loading, event, venue]);

  useEffect(() => {
    let cancelled = false;
    setStatsLoading(true);
    setStatsDenied(false);
    setStatsError('');
    apiGetEventStats(eventId)
      .then((s) => { if (!cancelled) setStats(s); })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Erreur';
        if (/access denied/i.test(msg)) setStatsDenied(true);
        else setStatsError(msg);
      })
      .finally(() => { if (!cancelled) setStatsLoading(false); });
    return () => { cancelled = true; };
  }, [eventId]);

  /**
   * « CLICK & COLLECT INDISPONIBLE » (28/11/2026, Rémi) : un match sans assez
   * d'affluence pour monter le service. Une coche, enregistrée tout de suite :
   * l'app affiche le message à la place de l'heure d'ouverture.
   */
  const [changementCC, setChangementCC] = useState(false);
  async function basculerClickCollect(indisponible: boolean) {
    if (!event) return;
    setChangementCC(true);
    try {
      const maj = await apiUpdateEvent(orgId, eventId, { clickCollectIndisponible: indisponible });
      setEvent((ev) => (ev ? { ...ev, clickCollectIndisponible: maj.clickCollectIndisponible ?? indisponible } : ev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setChangementCC(false);
    }
  }

  async function handleStatusChange() {
    if (!event || newStatus === event.status) return;
    setChangingStatus(true);
    try {
      const updated = await apiUpdateEventStatus(orgId, eventId, newStatus);
      setEvent(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setChangingStatus(false);
    }
  }

  /**
   * ACTIVER / DÉSACTIVER UN POINT DE RETRAIT POUR CET ÉVÉNEMENT (16/11/2026).
   *
   * Les points de retrait se créent dans la section « Points de retrait » et
   * s'attachent d'office à chaque événement. Ici, on ne fait plus que
   * désactiver celui qui ne sert pas ce soir — ou le réactiver.
   */
  async function basculerPointDeRetrait(supplierId: string, actif: boolean) {
    setBasculeId(supplierId);
    try {
      if (actif) await apiDetachSupplier(orgId, eventId, supplierId);
      else await apiAttachSupplier(orgId, eventId, supplierId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBasculeId(null);
    }
  }

  async function handleCreatePickupPoint(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setCreatingPp(true);
    setPpError('');
    try {
      await apiCreatePickupPoint(orgId, {
        name: ppName.trim(),
        venueId: event.venueId,
        eventId: event.id,
        supplierId: ppSupplierId || undefined,
      });
      setPpName('');
      await load();
    } catch (err) {
      setPpError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setCreatingPp(false);
    }
  }

  async function handleDeletePickupPoint(ppId: string) {
    if (!confirm('Supprimer ce point de retrait ?')) return;
    try {
      await apiDeletePickupPoint(orgId, ppId);
      await load();
    } catch (err) {
      setPpError(err instanceof Error ? err.message : 'Erreur');
    }
  }

  // Génère N créneaux consécutifs de durée fixe à partir d'une heure de départ.
  async function handleGenerateSlots(e: React.FormEvent) {
    e.preventDefault();
    setBulkBusy(true);
    setBulkError('');
    try {
      const count = parseInt(bulkForm.count, 10);
      const durationMin = parseInt(bulkForm.duration, 10);
      const capacity = parseInt(bulkForm.capacity, 10);
      if (!bulkForm.start) throw new Error('Heure de départ requise');
      if (isNaN(count) || count < 1 || count > 100) throw new Error('Nombre de créneaux : 1 à 100');
      if (isNaN(durationMin) || durationMin < 1) throw new Error('Durée invalide');
      if (isNaN(capacity) || capacity < 1) throw new Error('Capacité invalide');

      let cursor = new Date(bulkForm.start);
      for (let i = 0; i < count; i++) {
        const start = new Date(cursor);
        const end = new Date(cursor.getTime() + durationMin * 60 * 1000);
        const fmt = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        await apiCreateSlot(eventId, {
          startAt: start.toISOString(),
          endAt: end.toISOString(),
          capacity,
          label: `${fmt(start)} – ${fmt(end)}`,
        });
        cursor = end;
      }
      setBulkForm({ start: '', count: '6', duration: '15', capacity: '20' });
      await load();
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleCreateSlot(e: React.FormEvent) {
    e.preventDefault();
    setCreatingSlot(true);
    setSlotError('');
    try {
      await apiCreateSlot(eventId, {
        startAt: new Date(slotForm.startAt).toISOString(),
        endAt: new Date(slotForm.endAt).toISOString(),
        capacity: parseInt(slotForm.capacity, 10),
        label: slotForm.label.trim() || undefined,
      });
      setSlotForm({ startAt: '', endAt: '', capacity: '20', label: '' });
      await load();
    } catch (err) {
      setSlotError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setCreatingSlot(false);
    }
  }

  async function handleDeleteSlot(slotId: string) {
    if (!confirm('Supprimer ce créneau ?')) return;
    try {
      await apiDeleteSlot(eventId, slotId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  }

  async function handleSaveBranding(e: React.FormEvent) {
    e.preventDefault();
    setSavingBrand(true);
    setBrandError('');
    setBrandSuccess('');
    try {
      const body: { description?: string; logoUrl?: string; primaryColor?: string } = {
        description: brandDesc.trim(),
      };
      if (brandLogo.trim()) body.logoUrl = brandLogo.trim();
      if (brandColor.trim()) body.primaryColor = brandColor.trim();
      const updated = await apiUpdateEvent(orgId, eventId, body);
      setEvent(updated);
      setBrandSuccess('Branding sauvegardé.');
    } catch (err) {
      setBrandError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSavingBrand(false);
    }
  }

  function toggleGroup(groupId: string) {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }

  /**
   * RENOMMER UN ÉVÉNEMENT.
   *
   * Le nom est ce que le supporter lit partout : la carte d'accueil, « À ne
   * pas manquer », le ticket de sa commande et son reçu. Un « test » oublié ou
   * une faute de frappe s'y voyait sans qu'aucun écran ne permette de la
   * corriger — le serveur l'acceptait, l'admin ne le proposait pas.
   *
   * Les mêmes règles que le serveur, vérifiées AVANT d'envoyer : un refus du
   * serveur reste possible (match terminé entre-temps), et son message, déjà
   * en français, s'affiche alors sous le champ.
   */
  /**
   * CHANGER LA DATE OU L'HEURE D'UN MATCH.
   *
   * Le serveur le permettait ; aucun écran ne le proposait. Un match reporté
   * obligeait à le supprimer et le recréer — en perdant son lien Flaix, son
   * adversaire et son blason.
   *
   * La saisie est en heure LOCALE du navigateur (celle que le club lit), et
   * part en heure UNIVERSELLE : aucune ambiguïté sur le fuseau du serveur.
   */
  async function handleDates(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    const debut = debutSaisi ?? versSaisieLocale(event.startAt);
    const fin = finSaisie ?? versSaisieLocale(event.endAt);
    setDatesErreur('');
    setDatesOk(false);
    if (!debut || !fin) {
      setDatesErreur('Renseigne le début et la fin.');
      return;
    }
    if (new Date(fin) <= new Date(debut)) {
      setDatesErreur(
        'La fin doit être après le début — pour un match qui finit après minuit, mets la date du lendemain.',
      );
      return;
    }
    setDatesEnCours(true);
    try {
      const maj = await apiUpdateEvent(orgId, event.id, {
        startAt: new Date(debut).toISOString(),
        endAt: new Date(fin).toISOString(),
      });
      setEvent((ev) => (ev ? { ...ev, startAt: maj.startAt, endAt: maj.endAt } : ev));
      setDebutSaisi(null);
      setFinSaisie(null);
      setDatesOk(true);
    } catch (err) {
      setDatesErreur(err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setDatesEnCours(false);
    }
  }

  async function handleRenommer(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    const nom = nouveauNom.trim();
    if (nom === event.name) {
      setRenommage(false);
      return;
    }
    if (nom.length < 2) {
      setRenommageErreur('Le nom de l’événement doit faire au moins 2 caractères.');
      return;
    }
    if (nom.length > 150) {
      setRenommageErreur('Le nom de l’événement ne peut pas dépasser 150 caractères.');
      return;
    }
    setRenommageEnCours(true);
    setRenommageErreur('');
    try {
      const maj = await apiUpdateEvent(orgId, eventId, { name: nom });
      // Seul le nom : la réponse du PATCH ne porte ni les groupes ni les
      // fournisseurs, et les reprendre en bloc viderait leurs cartes.
      setEvent((ev) => (ev ? { ...ev, name: maj.name } : ev));
      setRenommage(false);
    } catch (err) {
      setRenommageErreur(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setRenommageEnCours(false);
    }
  }

  async function handleSaveAccess(e: React.FormEvent) {
    e.preventDefault();
    setSavingAccess(true);
    setAccessError('');
    setAccessSuccess('');
    try {
      // When PUBLIC, group links are irrelevant — clear them so the event isn't
      // left with stale restrictions if it flips back to PRIVATE later.
      const groupIds = visibility === 'PRIVATE' ? [...selectedGroupIds] : [];
      const updated = await apiUpdateEvent(orgId, eventId, { visibility, groupIds });
      setEvent(updated);
      setVisibility(updated.visibility ?? visibility);
      setSelectedGroupIds(new Set((updated.groups ?? []).map((g) => g.groupId)));
      setAccessSuccess('Accès mis à jour.');
    } catch (err) {
      setAccessError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSavingAccess(false);
    }
  }

  if (loading) return <Shell>Chargement…</Shell>;
  if (error) return <Shell><ErrBanner msg={error} /></Shell>;
  if (!event) return null;

  const st = STATUS_STYLE[event.status] ?? { bg: BRAND.bgSubtle, color: BRAND.inkSoft };
  const attachedIds = new Set(suppliers.map((s) => s.id));

  /**
   * CE LIEU PASSE-T-IL PAR FLAIX ?
   *
   * Si oui, la commande, le paiement, les buvettes, les produits, les points
   * de retrait et les créneaux se règlent DANS FLAIX. Les proposer ici aussi
   * ne faisait pas qu'encombrer : un club qui créait des créneaux sur un
   * match Flaix les voyait enregistrés, sans jamais voir un client s'en
   * servir — et se demandait ce qui ne marchait pas.
   *
   * On le lit sur le LIEU et pas sur l'événement : c'est le lieu qui choisit
   * son parcours de commande, pour tous ses matchs à la fois.
   *
   * Tant que le lieu n'est pas chargé, on considère qu'il N'EST PAS en Flaix :
   * mieux vaut montrer brièvement trop de réglages que masquer ceux d'un lieu
   * Break Eat le temps d'un aller-retour.
   */
  const estFlaix = venue?.flaixEnabled === true;

  /**
   * CE QUE VIT VRAIMENT UN MATCH FLAIX (27/11/2026). Son statut reste
   * « brouillon » toute sa vie, et ce n'est pas une panne : le serveur ouvre la
   * commande à l'heure, avec le lien, quel que soit le statut (ADR-0009). On
   * montre donc l'état réel, pas le mot technique. Voir `lib/statut-evenement.ts`.
   */
  const etatFlaix = estFlaix ? etatCommandeFlaix(event, venue?.ordersOpenAt) : null;
  const pastille = etatFlaix ? COULEURS_TON[etatFlaix.ton] : st;
  // Les gestes d'un club sur un match Flaix : laisser Flaix décider, suspendre,
  // annuler, terminer. « Brouillon » et « Actif » y veulent dire la même chose.
  const laisserFlaix = event.status === 'DRAFT' || event.status === 'ACTIVE' ? event.status : 'ACTIVE';
  const choixStatut = estFlaix
    ? [
        { value: laisserFlaix, label: event.status === 'PAUSED' ? 'Rouvrir la commande' : 'Laisser Flaix décider' },
        { value: 'PAUSED', label: 'Suspendre la commande' },
        { value: 'CANCELLED', label: 'Annuler le match' },
        { value: 'ENDED', label: 'Terminer' },
      ]
    : EVENT_STATUSES.map((s) => ({ value: s, label: libelleStatut(s) }));

  return (
    <div style={{ padding: '30px 36px 56px', fontFamily: BRAND.font }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        {renommage ? (
          <form onSubmit={handleRenommer} style={{ marginBottom: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <input
                autoFocus
                aria-label="Nom de l'événement"
                value={nouveauNom}
                maxLength={150}
                onChange={(e) => { setNouveauNom(e.target.value); setRenommageErreur(''); }}
                onKeyDown={(e) => { if (e.key === 'Escape') { setRenommage(false); setRenommageErreur(''); } }}
                style={{
                  fontFamily: BRAND.fontDisplay, fontSize: 24, fontWeight: 800, color: BRAND.ink,
                  letterSpacing: -0.4, padding: '6px 12px', borderRadius: 10,
                  border: `1.5px solid ${renommageErreur ? '#dc2626' : BRAND.orange}`,
                  outline: 'none', minWidth: 280, flex: '1 1 320px', maxWidth: 620,
                }}
              />
              <button
                type="submit"
                disabled={renommageEnCours}
                style={{
                  background: BRAND.orange, color: '#fff', border: 'none', borderRadius: 6,
                  padding: '9px 16px', fontWeight: 600, fontSize: 13, fontFamily: 'inherit',
                  cursor: renommageEnCours ? 'wait' : 'pointer', opacity: renommageEnCours ? 0.6 : 1,
                }}
              >
                {renommageEnCours ? 'Enregistrement…' : 'Enregistrer'}
              </button>
              <button
                type="button"
                onClick={() => { setRenommage(false); setRenommageErreur(''); }}
                style={{
                  background: 'transparent', color: BRAND.inkSoft, border: `1px solid ${BRAND.border}`,
                  borderRadius: 6, padding: '8px 14px', fontWeight: 600, fontSize: 13,
                  fontFamily: 'inherit', cursor: 'pointer',
                }}
              >
                Annuler
              </button>
            </div>
            {renommageErreur ? (
              <div role="alert" style={{ color: '#dc2626', fontSize: 13, marginTop: 6 }}>{renommageErreur}</div>
            ) : (
              <div style={{ color: BRAND.grey, fontSize: 12.5, marginTop: 6 }}>
                C&apos;est ce nom que le supporter lit dans l&apos;app, sur son ticket et sur son reçu.
              </div>
            )}
          </form>
        ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4, flexWrap: 'wrap' }}>
          <h1 style={{ fontFamily: BRAND.fontDisplay, fontSize: 30, fontWeight: 800, color: BRAND.ink, margin: 0, letterSpacing: -0.6 }}>
            {event.name}
          </h1>
          <span style={{ background: pastille.bg, color: pastille.color, borderRadius: 999, padding: '3px 12px', fontSize: 12, fontWeight: 600 }}>
            {etatFlaix ? etatFlaix.libelle : libelleStatut(event.status)}
          </span>
          {/*
            Un match terminé ou annulé ne se modifie plus — le serveur le
            refuse. Le bouton reste VISIBLE mais grisé, avec la raison au
            survol : un bouton qui disparaît laisse croire que la fonction
            n'existe pas.
          */}
          {(() => {
            // Importé de Flaix (25/11/2026) : le nom se modifie dans Flaix.
            const fige = event.status === 'ENDED' || event.status === 'CANCELLED' || Boolean(event.flaixEventId);
            return (
              <button
                type="button"
                disabled={fige}
                title={fige ? 'Un événement terminé ou annulé ne se renomme plus.' : 'Renommer l’événement'}
                onClick={() => { setNouveauNom(event.name); setRenommageErreur(''); setRenommage(true); }}
                // ORANGE PLEIN, et plus un contour gris : à côté d'un titre de
                // 30 px, le bouton discret passait pour une étiquette (remarque
                // de Rémi, 10/11). Le nom est ce que lit le supporter — sa
                // correction doit se trouver du premier coup d'œil.
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  background: fige ? BRAND.bgSubtle : BRAND.orange,
                  border: 'none', borderRadius: 999,
                  padding: '8px 16px', fontSize: 14, fontWeight: 700,
                  color: fige ? BRAND.grey : '#fff',
                  boxShadow: fige ? 'none' : '0 2px 8px rgba(253,64,0,0.25)',
                  cursor: fige ? 'not-allowed' : 'pointer', opacity: fige ? 0.7 : 1,
                  fontFamily: 'inherit',
                }}
              >
                <Pencil size={15} /> Renommer l&apos;événement
              </button>
            );
          })()}
        </div>
        )}
        <div style={{ color: BRAND.grey, fontSize: 13 }}>
          {new Date(event.startAt).toLocaleString('fr-FR')} → {new Date(event.endAt).toLocaleString('fr-FR')}
          {' · ID : '}
          <code style={{ background: BRAND.bgSubtle, padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>{event.id}</code>
        </div>
      </div>

      {/*
        DATE ET HORAIRES — en premier : c'est ce qu'on vient corriger le plus
        souvent (match reporté, horaire confirmé tard par la ligue).
      */}
      <Card title="Date et horaires">
        {event.flaixEventId ? (
          // IMPORTÉ DU CALENDRIER FLAIX (25/11/2026) : le serveur refuserait
          // de toute façon, et l'import réécrirait dans les 5 minutes.
          <p style={{ margin: 0, fontSize: 13.5, color: BRAND.inkSoft, lineHeight: 1.5 }}>
            {/* Ce que Flaix dit, lu ici (Rémi, 06/12/2026 : « Flaix est propriétaire de
                cette configuration ; le super admin et l'app font remonter ce qu'ils lisent »). */}
            <strong style={{ display: 'block', color: BRAND.ink, fontSize: 15, marginBottom: 6 }}>
              {new Date(event.startAt).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
              {' → '}
              {new Date(event.endAt).toLocaleString(
                'fr-FR',
                new Date(event.endAt).toDateString() === new Date(event.startAt).toDateString()
                  ? { hour: '2-digit', minute: '2-digit' }
                  : { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' },
              )}
            </strong>
            Cet événement vient du <strong>calendrier Flaix</strong> : son nom, ses horaires, son lien de commande
            et l&apos;heure d&apos;ouverture se modifient dans Flaix, et BreakEat suit en une minute le jour du match, en 5 minutes au plus les autres jours.
            {event.ordersOpenAt
              ? ` La commande ouvre le ${new Date(event.ordersOpenAt).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.`
              : ''}{' '}
            {/* 06/12/2026 : terminé dans Flaix, l'événement sort de son calendrier ;
                BreakEat le ferme seul dans les 5 minutes. « Terminer » reste à la main. */}
            Terminé dans Flaix, il se ferme ici dans les 5 minutes. Pour le fermer tout de suite :
            statut <strong>« Terminer »</strong>, plus bas.
          </p>
        ) : event.status === 'ENDED' || event.status === 'CANCELLED' ? (
          <p style={{ margin: 0, fontSize: 13.5, color: BRAND.grey }}>
            Un événement terminé ou annulé ne se modifie plus.
          </p>
        ) : (
          <form onSubmit={handleDates}>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, fontWeight: 600, color: BRAND.inkSoft }}>
                Début
                <input
                  type="datetime-local"
                  value={debutSaisi ?? versSaisieLocale(event.startAt)}
                  onChange={(e) => {
                    setDebutSaisi(e.target.value);
                    setDatesOk(false);
                  }}
                  required
                  style={champDate}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, fontWeight: 600, color: BRAND.inkSoft }}>
                Fin
                <input
                  type="datetime-local"
                  value={finSaisie ?? versSaisieLocale(event.endAt)}
                  onChange={(e) => {
                    setFinSaisie(e.target.value);
                    setDatesOk(false);
                  }}
                  required
                  style={champDate}
                />
              </label>
              <button
                type="submit"
                disabled={datesEnCours || (debutSaisi === null && finSaisie === null)}
                style={{
                  background: BRAND.orange,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 999,
                  padding: '10px 20px',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  opacity: datesEnCours || (debutSaisi === null && finSaisie === null) ? 0.45 : 1,
                }}
              >
                {datesEnCours ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
            {datesErreur ? (
              <div role="alert" style={{ color: '#dc2626', fontSize: 13, marginTop: 8 }}>{datesErreur}</div>
            ) : datesOk ? (
              <div style={{ color: '#16a34a', fontSize: 13, marginTop: 8 }}>
                Enregistré. L&apos;application affiche déjà le nouvel horaire.
              </div>
            ) : null}
          </form>
        )}
      </Card>

      {estFlaix ? (
        <>
          {/*
            LE BANDEAU DIT POURQUOI LA FICHE EST COURTE.

            Sans lui, un club habitué aux réglages complets croirait à une
            panne en ne trouvant plus ses créneaux. La phrase dit OÙ ils sont
            passés — dans Flaix — plutôt que de les faire disparaître sans
            explication.
          */}
          <div
            style={{
              background: '#fff6f2',
              border: '1px solid #ffd9c9',
              borderRadius: 12,
              padding: '14px 18px',
              marginBottom: 18,
              fontSize: 13.5,
              color: BRAND.inkSoft,
              lineHeight: 1.55,
            }}
          >
            <strong style={{ color: BRAND.ink }}>Ce lieu passe par Flaix.</strong> La commande, le
            paiement, les buvettes, les produits et les créneaux de retrait se règlent dans Flaix.
            Ici, tu renseignes seulement ce que l&apos;application affiche&nbsp;: le lien de
            commande, l&apos;adversaire, son blason et l&apos;affiche.
          </div>

          {/*
            LES RÉGLAGES QUI MANQUAIENT À LA FICHE.

            Ils ne vivaient que dans la liste des événements, et seulement pour
            les matchs À VENIR. Un club qui ouvrait la fiche d'un match pour
            corriger son blason n'y trouvait rien ; un match terminé, lui,
            n'apparaissait plus nulle part.

            La MÊME ligne que la liste, avec la même validation : deux
            formulaires pour les mêmes champs finiraient par accepter des
            choses différentes.
          */}
          <Card title="Commande Flaix et affichage">
            <LiensCommandeFlaix
              orgId={orgId}
              events={[event]}
              modeContinu={venue?.operatingMode === 'PERMANENT'}
              portee="evenement"
              // Le lien d'un événement importé vient de Flaix (25/11/2026) :
              // seuls l'adversaire, le blason et l'affiche restent ici.
              avecLien={!event.flaixEventId}
              onSaved={(maj) => {
                const m = maj.find((x) => x.id === event.id);
                // `{ ...e, ...m }` : le serveur ne rend QUE ce qu'il a écrit,
                // et une clé absente ne doit pas effacer ce qui est en base.
                if (m) setEvent((e) => (e ? { ...e, ...m } : e));
              }}
            />
          </Card>
        </>
      ) : null}
      {/*
        L'ADVERSAIRE SUR UN LIEU BREAKEAT AUSSI (Rémi, 16/11/2026). Il n'était
        modifiable que sur un lieu Flaix : au Vélodrome, on renommait le match
        mais on ne pouvait plus corriger l'adversaire saisi à la création. Même
        éditeur, sans le champ de lien Flaix ; le serveur l'acceptait déjà.
      */}
      {!estFlaix && !event.isPermanentContainer ? (
        <Card title="Adversaire, blason et affiche">
          <LiensCommandeFlaix
            orgId={orgId}
            events={[event]}
            modeContinu={false}
            portee="evenement"
            avecLien={false}
            onSaved={(maj) => {
              const m = maj.find((x) => x.id === event.id);
              if (m) setEvent((e) => (e ? { ...e, ...m } : e));
            }}
          />
        </Card>
      ) : null}

      {/*
        LES CHIFFRES BREAK EAT — masqués sur un lieu Flaix, parce qu'ils y
        valent ZÉRO. Les commandes passent par Flaix et n'entrent jamais dans
        cette base : afficher « 0 commande, 0 € » sous un match plein ferait
        croire à une panne. Le rapport Flaix, juste en dessous, porte les vrais.
      */}
      {!estFlaix && (
      <Card title="Statistiques de l'événement" id="statistiques">
        {statsLoading ? (
          <p style={{ color: BRAND.grey, fontSize: 14, margin: 0 }}>Chargement des statistiques…</p>
        ) : statsDenied ? (
          <p style={{ color: BRAND.grey, fontSize: 14, margin: 0 }}>
            Le chiffre d&apos;affaires est réservé aux rôles Administrateur d&apos;organisation et Manager.
          </p>
        ) : statsError ? (
          <div style={{ color: '#dc2626', fontSize: 14 }}>{statsError}</div>
        ) : stats ? (
          <>
            {/* KPI tiles — BreakEat et Flaix ensemble (14/12/2026). */}
            {(() => {
              const c = avecFlaix(stats, stats.flaix);
              return (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: c.flaix ? 8 : 20 }}>
                    <StatTile
                      label="CA HT"
                      value={euros(c.caHtCents)}
                      sub={c.flaix ? `dont ${euros(c.flaix.caHtCents)} via Flaix` : sousTitreTva(stats.revenue)}
                      accent
                    />
                    <StatTile
                      label="CA TTC"
                      value={euros(c.caTtcCents)}
                      sub={c.flaix ? `dont ${euros(c.flaix.caTtcCents)} via Flaix` : 'Encaissé'}
                    />
                    <StatTile
                      label="Commandes"
                      value={intFmt(c.commandes)}
                      sub={c.flaix ? `dont ${intFmt(c.flaix.commandes)} via Flaix` : 'Payées'}
                    />
                    <StatTile
                      label="Panier moyen TTC"
                      value={euros(c.panierTtcCents)}
                      sub={`HT ${euros(c.panierHtCents)}`}
                    />
                  </div>
                  {c.flaix && (
                    <p style={{ fontSize: 12, color: BRAND.grey, margin: '0 0 20px' }}>
                      Commandes Flaix remises comptées {depuisLe(c.flaix.depuis)}. La répartition par statut et
                      les meilleures ventes ne concernent que les commandes BreakEat.
                    </p>
                  )}
                </>
              );
            })()}

            {/* Orders by status */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: BRAND.inkSoft, marginBottom: 8 }}>
                Répartition par statut
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {STATUS_ORDER.map((s) => {
                  const count = stats.ordersByStatus[s] ?? 0;
                  const sty = ORDER_STATUS_STYLE[s];
                  const on = count > 0;
                  return (
                    <div
                      key={s}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 12px',
                        borderRadius: 999,
                        background: on ? sty.bg : BRAND.bgSubtle,
                        border: `1px solid ${on ? sty.bg : BRAND.border}`,
                        opacity: on ? 1 : 0.55,
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 600, color: on ? sty.color : BRAND.grey }}>
                        {ORDER_STATUS_LABEL[s]}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: on ? sty.color : BRAND.grey }}>
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top products */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: BRAND.inkSoft, marginBottom: 8 }}>
                Top produits
              </div>
              {stats.topProducts.length === 0 ? (
                <p style={{ color: BRAND.grey, fontSize: 13, margin: 0 }}>Aucune vente pour le moment.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {stats.topProducts.map((p, i) => (
                    <div
                      key={p.productId}
                      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: BRAND.bgSubtle, borderRadius: 8 }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 700, color: BRAND.grey, width: 22, textAlign: 'center' }}>
                        {i + 1}
                      </span>
                      <span style={{ flex: 1, fontWeight: 600, fontSize: 14, color: BRAND.ink, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name}
                      </span>
                      <span style={{ fontSize: 13, color: BRAND.grey, whiteSpace: 'nowrap' }}>
                        ×{intFmt(p.quantity)}
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: BRAND.ink, minWidth: 90, textAlign: 'right' }}>
                        {euros(p.revenueCents)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </Card>

      )}

      {/* Le rapport Flaix : juste sous les chiffres, c'est le même geste — lire
          comment s'est passé le match. */}
      {/*
        LE RAPPORT N'EXISTE QU'APRÈS LE MATCH. Un champ vide offert avant le
        coup d'envoi laissait croire qu'il manquait quelque chose à la
        préparation (remarque de Rémi, 10/11). Avant la fin : une ligne qui
        dit quand revenir. Un lien déjà collé reste toujours visible.
      */}
      <Card title="Rapport Flaix" id={estFlaix ? 'statistiques' : undefined}>
        {event.flaixReportUrl ||
        event.status === 'ENDED' ||
        new Date(event.endAt).getTime() <= Date.now() ? (
          <RapportFlaix
            orgId={orgId}
            eventId={event.id}
            lien={event.flaixReportUrl ?? null}
            onChange={(lien) => setEvent((e) => (e ? { ...e, flaixReportUrl: lien } : e))}
          />
        ) : (
          <p style={{ margin: 0, fontSize: 13.5, color: BRAND.grey, lineHeight: 1.55 }}>
            Rien à faire avant le match : Flaix produit son rapport une fois l&apos;événement
            terminé. Reviens ici après le{' '}
            {new Date(event.endAt).toLocaleString('fr-FR', {
              day: 'numeric',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            pour coller son adresse.
          </p>
        )}
      </Card>

      {/* Status change */}
      <Card title="Statut de l'événement">
        {/* L'AUTOMATISME, DIT LÀ OÙ ON CHERCHE (16/11/2026) : sans cette
            phrase, un club continuerait d'ouvrir à la main ce qui s'ouvre seul. */}
        {!estFlaix && !event.isPermanentContainer ? (
          <p style={{ color: BRAND.grey, fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>
            <strong style={{ color: BRAND.ink }}>Automatique.</strong> Un événement en brouillon passe en
            actif à l&apos;heure d&apos;ouverture de la commande du lieu
            {venue?.ordersOpenAt ? ` (${venue.ordersOpenAt} le jour de l’événement)` : ''}, et ses points
            de retrait s&apos;ouvrent avec lui. À l&apos;heure de fin, il passe en terminé et ses points de
            retrait se ferment. Tu peux toujours le changer à la main ci-dessous ; le comptoir garde son
            bouton « fermer ».
          </p>
        ) : null}
        {etatFlaix ? (
          <div style={{ margin: '0 0 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                style={{
                  background: pastille.bg,
                  color: pastille.color,
                  borderRadius: 999,
                  padding: '4px 12px',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {etatFlaix.libelle}
              </span>
              <span style={{ fontSize: 13, color: BRAND.ink }}>{etatFlaix.detail}</span>
            </div>
            <p style={{ color: BRAND.grey, fontSize: 13, margin: '10px 0 0', lineHeight: 1.5 }}>
              <strong style={{ color: BRAND.ink }}>Géré par Flaix.</strong> La commande s&apos;ouvre à
              l&apos;heure donnée par Flaix et se ferme à la fin du match, toute seule : rien à
              activer. Ici, tu peux seulement la suspendre (buvette débordée), annuler le match ou
              le terminer plus tôt.
            </p>
          </div>
        ) : null}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 14, background: BRAND.surface, fontFamily: 'inherit' }}
          >
            {choixStatut.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <button
            onClick={handleStatusChange}
            disabled={changingStatus || newStatus === event.status}
            onMouseEnter={(e) => { if (!(changingStatus || newStatus === event.status)) e.currentTarget.style.background = BRAND.orangeDark; }}
            onMouseLeave={(e) => { if (!(changingStatus || newStatus === event.status)) e.currentTarget.style.background = BRAND.orange; }}
            style={{
              background: newStatus === event.status ? BRAND.border : BRAND.orange,
              color: newStatus === event.status ? BRAND.grey : '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '8px 16px',
              fontWeight: 600,
              fontSize: 13,
              cursor: newStatus === event.status ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              transition: 'background 0.15s ease',
            }}
          >
            {changingStatus ? 'Mise à jour…' : 'Appliquer'}
          </button>
          <span style={{ fontSize: 13, color: BRAND.grey }}>
            Statut enregistré : <strong>{libelleStatut(event.status)}</strong>
          </span>
        </div>
        <label
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
            marginTop: 16,
            padding: '12px 14px',
            borderRadius: 10,
            border: `1.5px solid ${event.clickCollectIndisponible ? '#fca5a5' : BRAND.border}`,
            background: event.clickCollectIndisponible ? '#fef2f2' : BRAND.surface,
            cursor: changementCC ? 'wait' : 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={event.clickCollectIndisponible === true}
            disabled={changementCC}
            onChange={(e) => void basculerClickCollect(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span>
            <span style={{ fontSize: 14, fontWeight: 600, color: BRAND.ink }}>
              Click &amp; Collect indisponible pour cet événement
            </span>
            <span style={{ display: 'block', fontSize: 12.5, color: BRAND.grey, marginTop: 2 }}>
              Pas assez d&apos;affluence pour monter le service ? Coche : l&apos;app affiche
              « Click &amp; Collect indisponible pour cet événement » à la place de l&apos;heure
              d&apos;ouverture, et personne ne peut commander. Décoche pour rouvrir.
            </span>
          </span>
        </label>
      </Card>

      {/* Access & visibility (Phase 14.7) */}
      <Card title="Accès & visibilité">
        <form onSubmit={handleSaveAccess}>
          <p style={{ color: BRAND.grey, fontSize: 13, margin: '0 0 16px', maxWidth: 620 }}>
            Un événement <strong>public</strong> est visible et commandable par tous. Un
            événement <strong>privé</strong> n&apos;est accessible qu&apos;aux membres des
            groupes sélectionnés ci-dessous — les autres reçoivent une erreur 404.
          </p>

          {/* Visibility radios */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
            {(['PUBLIC', 'PRIVATE'] as EventVisibility[]).map((v) => {
              const active = visibility === v;
              return (
                <button
                  type="button"
                  key={v}
                  onClick={() => setVisibility(v)}
                  style={{
                    flex: 1,
                    minWidth: 200,
                    textAlign: 'left',
                    background: active ? BRAND.orangeTint : BRAND.bg,
                    border: `1.5px solid ${active ? BRAND.orange : BRAND.border}`,
                    borderRadius: 10,
                    padding: '12px 16px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      color: active ? BRAND.orange : BRAND.ink,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ display: 'inline-flex' }}>{v === 'PUBLIC' ? <Globe size={15} strokeWidth={1.9} /> : <Lock size={15} strokeWidth={1.9} />}</span>
                    {v === 'PUBLIC' ? 'Public' : 'Privé'}
                  </div>
                  <div style={{ fontSize: 12, color: BRAND.grey, marginTop: 3 }}>
                    {v === 'PUBLIC'
                      ? 'Ouvert à tous les utilisateurs.'
                      : 'Réservé aux groupes choisis.'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Group multi-select (only when PRIVATE) */}
          {visibility === 'PRIVATE' && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft }}>
                Groupes autorisés ({selectedGroupIds.size} sélectionné
                {selectedGroupIds.size !== 1 ? 's' : ''})
              </label>
              {orgGroups.length === 0 ? (
                <div
                  style={{
                    marginTop: 8,
                    padding: '12px 14px',
                    background: BRAND.bgSubtle,
                    borderRadius: 8,
                    border: `1px solid ${BRAND.border}`,
                    fontSize: 13,
                    color: BRAND.grey,
                  }}
                >
                  Aucun groupe dans cette organisation.{' '}
                  <Link href="/groups" style={{ color: BRAND.orange, fontWeight: 600 }}>
                    Créer un groupe →
                  </Link>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    maxHeight: 260,
                    overflowY: 'auto',
                  }}
                >
                  {orgGroups.map((g) => {
                    const checked = selectedGroupIds.has(g.id);
                    return (
                      <label
                        key={g.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '9px 12px',
                          background: checked ? BRAND.orangeTint : BRAND.bgSubtle,
                          border: `1px solid ${checked ? BRAND.orange : BRAND.border}`,
                          borderRadius: 8,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGroup(g.id)}
                          style={{ accentColor: BRAND.orange, width: 16, height: 16 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 14, color: BRAND.ink }}>
                            {g.name}
                          </div>
                          {g.emailDomain && (
                            <div style={{ fontSize: 12, color: BRAND.grey }}>@{g.emailDomain}</div>
                          )}
                        </div>
                        <span style={{ fontSize: 12, color: BRAND.grey }}>
                          {g._count?.members ?? 0} membre{(g._count?.members ?? 0) !== 1 ? 's' : ''}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {accessError && (
            <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 10 }}>{accessError}</div>
          )}
          {accessSuccess && (
            <div style={{ color: '#16a34a', fontSize: 13, marginBottom: 10 }}>{accessSuccess}</div>
          )}

          <button
            type="submit"
            disabled={savingAccess}
            onMouseEnter={(e) => {
              if (!savingAccess) e.currentTarget.style.background = BRAND.orangeDark;
            }}
            onMouseLeave={(e) => {
              if (!savingAccess) e.currentTarget.style.background = BRAND.orange;
            }}
            style={{
              background: savingAccess ? BRAND.grey : BRAND.orange,
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '8px 20px',
              fontWeight: 600,
              fontSize: 13,
              cursor: savingAccess ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              transition: 'background 0.15s ease',
            }}
          >
            {savingAccess ? 'Sauvegarde…' : 'Sauvegarder l’accès'}
          </button>
        </form>
      </Card>

      {/* Fournisseurs, produits, points de retrait, créneaux, QR, branding et
          poste opérateur : tout le parcours de commande BREAK EAT. Sur un lieu
          Flaix, c'est Flaix qui les tient — les proposer ici créait des
          réglages qu'aucun client ne verrait jamais. */}
      {!estFlaix && (
      <Card title={`Points de retrait de l’événement (${suppliers.length} sur ${orgSuppliers.length})`}>
        <p style={{ color: BRAND.grey, fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>
          Tous les points de retrait du lieu sont rattachés d&apos;office à l&apos;événement. Désactive
          celui qui ne sert pas ce jour-là. Pour en créer un, va dans <strong>Configuration → Points de
          retrait</strong>.
        </p>
        {orgSuppliers.length === 0 ? (
          <p style={{ color: BRAND.grey, fontSize: 14, margin: 0 }}>
            Aucun point de retrait. Crée-le dans Configuration → Points de retrait : il rejoindra cet
            événement tout seul.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {orgSuppliers.map((s) => {
              const actif = attachedIds.has(s.id);
              return (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    background: actif ? BRAND.bgSubtle : BRAND.surface,
                    borderRadius: 8,
                    border: `1px solid ${BRAND.border}`,
                    opacity: actif ? 1 : 0.7,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: BRAND.ink }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: actif ? '#047857' : BRAND.grey }}>
                      {actif ? 'Actif sur cet événement' : 'Désactivé pour cet événement'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void basculerPointDeRetrait(s.id, actif)}
                    disabled={basculeId === s.id}
                    style={{
                      background: actif ? 'none' : BRAND.orange,
                      border: actif ? '1px solid #fca5a5' : 'none',
                      color: actif ? '#dc2626' : '#fff',
                      borderRadius: 6,
                      padding: '5px 12px',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: basculeId === s.id ? 'wait' : 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    {basculeId === s.id ? '…' : actif ? 'Désactiver' : 'Réactiver'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      )}

      {/* Venue info */}
      <Card title="Lieu">
        {venue ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: BRAND.ink }}>{venue.name}</div>
              <div style={{ fontSize: 13, color: BRAND.grey, marginTop: 2 }}>{venue.address}</div>
            </div>
            <code style={{ background: BRAND.bgSubtle, padding: '3px 8px', borderRadius: 4, fontSize: 11, color: BRAND.grey }}>{venue.id}</code>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <p style={{ color: BRAND.grey, fontSize: 14, margin: 0 }}>Venue ID : </p>
            <code style={{ background: BRAND.bgSubtle, padding: '3px 8px', borderRadius: 4, fontSize: 11 }}>{event.venueId}</code>
          </div>
        )}
      </Card>

      {!estFlaix && (
        <>
      {/* Suppliers — add link to manage products */}
      {suppliers.length > 0 && (
        <Card title="Gérer les produits par point de retrait">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {suppliers.map((s) => (
              <Link
                key={s.id}
                href={`/suppliers/${s.id}`}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: BRAND.bgSubtle, borderRadius: 8, border: `1px solid ${BRAND.border}`, textDecoration: 'none', color: 'inherit' }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: BRAND.ink }}>{s.name}</div>
                  {s.preparationZone && <div style={{ fontSize: 12, color: BRAND.grey }}>Zone : {s.preparationZone}</div>}
                </div>
                <span style={{ color: BRAND.orange, fontSize: 13, fontWeight: 600 }}>Gérer les produits →</span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Pickup Points */}
      <Card title={`Comptoirs de retrait (${pickupPoints.length})`}>
        <p style={{ color: BRAND.grey, fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>
          Rattache jusqu&apos;à <strong>4 comptoirs par point de retrait</strong>. Le client choisit
          où récupérer sa commande.
        </p>
        <form onSubmit={handleCreatePickupPoint} style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <input
            type="text"
            value={ppName}
            onChange={(e) => setPpName(e.target.value)}
            placeholder="Nom (ex: Comptoir Nord)"
            required
            style={{ flex: '1 1 200px', padding: '8px 12px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 14, fontFamily: 'inherit' }}
          />
          <select
            value={ppSupplierId}
            onChange={(e) => setPpSupplierId(e.target.value)}
            style={{ flex: '0 1 200px', padding: '8px 12px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 14, fontFamily: 'inherit', background: BRAND.bg, cursor: 'pointer' }}
          >
            <option value="">Sans buvette précise</option>
            {suppliers.map((s) => {
              const cnt = pickupPoints.filter((pp) => pp.supplierId === s.id).length;
              return <option key={s.id} value={s.id} disabled={cnt >= 4}>{s.name} ({cnt}/4){cnt >= 4 ? ' — plein' : ''}</option>;
            })}
          </select>
          <button
            type="submit"
            disabled={creatingPp || !ppName.trim()}
            onMouseEnter={(e) => { if (!(creatingPp || !ppName.trim())) e.currentTarget.style.background = BRAND.orangeDark; }}
            onMouseLeave={(e) => { if (!(creatingPp || !ppName.trim())) e.currentTarget.style.background = BRAND.orange; }}
            style={{ background: creatingPp ? BRAND.grey : BRAND.orange, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontWeight: 600, fontSize: 13, cursor: creatingPp || !ppName.trim() ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'background 0.15s ease' }}
          >
            {creatingPp ? '…' : '+ Ajouter'}
          </button>
        </form>
        {ppError && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 8 }}>{ppError}</div>}
        {pickupPoints.length === 0 ? (
          <p style={{ color: BRAND.grey, fontSize: 14, margin: 0 }}>Aucun point de retrait.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {pickupPoints.map((pp) => {
              const sup = suppliers.find((s) => s.id === pp.supplierId);
              return (
                <div key={pp.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: BRAND.bgSubtle, borderRadius: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: BRAND.ink }}>{pp.name}</div>
                    {sup && <div style={{ fontSize: 12, color: BRAND.orange, fontWeight: 600 }}>🍺 {sup.name}</div>}
                  </div>
                  <button
                    onClick={() => void navigator.clipboard?.writeText(pp.id)}
                    title="Copier l'ID"
                    style={{ background: BRAND.surface, border: `1px solid ${BRAND.border}`, borderRadius: 4, padding: '4px 8px', display: 'inline-flex', alignItems: 'center', cursor: 'pointer', fontFamily: 'inherit', color: BRAND.inkSoft }}
                  >
                    <Copy size={13} strokeWidth={2} />
                  </button>
                  <button
                    onClick={() => void handleDeletePickupPoint(pp.id)}
                    title="Supprimer"
                    style={{ background: 'none', border: '1px solid #fca5a5', color: '#dc2626', borderRadius: 4, padding: '4px 10px', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    Suppr.
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Time Slots */}
      <Card title={`Créneaux horaires (${slots.length})`}>
        {/* Générateur en lot — créneaux personnalisables, sans limite */}
        <div style={{ background: BRAND.orangeTint, borderRadius: 8, padding: 16, marginBottom: 16, border: `1px solid ${BRAND.orangeSoft}` }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: BRAND.orange, marginBottom: 4 }}>⚡ Générer en lot</div>
          <p style={{ fontSize: 12.5, color: BRAND.inkSoft, margin: '0 0 12px', lineHeight: 1.5 }}>
            Crée plusieurs créneaux consécutifs d&apos;un coup. Tu peux ensuite en ajouter / supprimer à volonté.
          </p>
          <form onSubmit={handleGenerateSlots}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr 0.8fr 0.8fr', gap: 10, marginBottom: 10 }}>
              <div>
                <label style={slotLbl}>1er créneau — début *</label>
                <input type="datetime-local" value={bulkForm.start} onChange={(e) => setBulkForm((f) => ({ ...f, start: e.target.value }))} required style={slotInp} />
              </div>
              <div>
                <label style={slotLbl}>Nombre</label>
                <input type="number" min="1" max="100" value={bulkForm.count} onChange={(e) => setBulkForm((f) => ({ ...f, count: e.target.value }))} style={slotInp} />
              </div>
              <div>
                <label style={slotLbl}>Durée (min)</label>
                <input type="number" min="1" value={bulkForm.duration} onChange={(e) => setBulkForm((f) => ({ ...f, duration: e.target.value }))} style={slotInp} />
              </div>
              <div>
                <label style={slotLbl}>Capacité</label>
                <input type="number" min="1" value={bulkForm.capacity} onChange={(e) => setBulkForm((f) => ({ ...f, capacity: e.target.value }))} style={slotInp} />
              </div>
            </div>
            {bulkError && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 8 }}>{bulkError}</div>}
            <button
              type="submit"
              disabled={bulkBusy}
              style={{ background: bulkBusy ? BRAND.grey : BRAND.orange, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontWeight: 600, fontSize: 13, cursor: bulkBusy ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
            >
              {bulkBusy ? 'Génération…' : `Générer ${bulkForm.count || '?'} créneaux`}
            </button>
          </form>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: BRAND.grey, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Ou ajouter un créneau précis</div>
        <form
          onSubmit={handleCreateSlot}
          style={{ background: BRAND.bgSubtle, borderRadius: 8, padding: 16, marginBottom: 16, border: `1px solid ${BRAND.border}` }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: 12, marginBottom: 8 }}>
            <div>
              <label style={slotLbl}>Début *</label>
              <input
                type="datetime-local"
                value={slotForm.startAt}
                onChange={(e) => setSlotForm((f) => ({ ...f, startAt: e.target.value }))}
                required
                style={slotInp}
              />
            </div>
            <div>
              <label style={slotLbl}>Fin *</label>
              <input
                type="datetime-local"
                value={slotForm.endAt}
                onChange={(e) => setSlotForm((f) => ({ ...f, endAt: e.target.value }))}
                required
                style={slotInp}
              />
            </div>
            <div>
              <label style={slotLbl}>Capacité *</label>
              <input
                type="number"
                min="1"
                value={slotForm.capacity}
                onChange={(e) => setSlotForm((f) => ({ ...f, capacity: e.target.value }))}
                required
                style={slotInp}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={slotLbl}>Label (affiché au client)</label>
              <input
                type="text"
                value={slotForm.label}
                onChange={(e) => setSlotForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="ex: 20:00 – 20:15"
                style={slotInp}
              />
            </div>
          </div>
          {slotError && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 8 }}>{slotError}</div>}
          <button
            type="submit"
            disabled={creatingSlot}
            onMouseEnter={(e) => { if (!creatingSlot) e.currentTarget.style.background = BRAND.orangeDark; }}
            onMouseLeave={(e) => { if (!creatingSlot) e.currentTarget.style.background = BRAND.orange; }}
            style={{ background: creatingSlot ? BRAND.grey : BRAND.orange, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontWeight: 600, fontSize: 13, cursor: creatingSlot ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'background 0.15s ease' }}
          >
            {creatingSlot ? '…' : '+ Créer le créneau'}
          </button>
        </form>
        {slots.length === 0 ? (
          <p style={{ color: BRAND.grey, fontSize: 14, margin: 0 }}>Aucun créneau.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {slots.map((s) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: BRAND.bgSubtle, borderRadius: 8 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: BRAND.ink }}>
                    {s.label ?? `${new Date(s.startAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – ${new Date(s.endAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
                  </div>
                  <div style={{ fontSize: 12, color: BRAND.grey }}>
                    {new Date(s.startAt).toLocaleDateString('fr-FR')} · Capacité : {s.capacity}
                  </div>
                </div>
                <span style={{ background: s.status === 'OPEN' ? '#d1fae5' : BRAND.bgSubtle, color: s.status === 'OPEN' ? '#065f46' : BRAND.grey, borderRadius: 999, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>
                  {s.status}
                </span>
                <button
                  onClick={() => void handleDeleteSlot(s.id)}
                  style={{ background: 'none', border: '1px solid #fca5a5', color: '#dc2626', borderRadius: 6, padding: '3px 8px', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Suppr.
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* QR Code */}
      <Card title="📱 QR Code de l'événement">
        <p style={{ color: BRAND.grey, fontSize: 14, margin: '0 0 16px' }}>
          Ce QR code ouvre directement cet événement dans l&apos;application Break Eat.
        </p>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=breakeat%3A%2F%2Fevent%2F${event.id}`}
            alt="QR Code"
            width={180}
            height={180}
            style={{ borderRadius: 8, border: `1px solid ${BRAND.border}` }}
          />
          <div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft, marginBottom: 4 }}>Deep Link</div>
              <code style={{ background: BRAND.bgSubtle, padding: '6px 10px', borderRadius: 6, fontSize: 12, display: 'block' }}>
                breakeat://event/{event.id}
              </code>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft, marginBottom: 4 }}>UUID Événement</div>
              <code style={{ background: BRAND.bgSubtle, padding: '6px 10px', borderRadius: 6, fontSize: 11, display: 'block' }}>
                {event.id}
              </code>
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              <button
                onClick={() => void navigator.clipboard?.writeText(`breakeat://event/${event.id}`)}
                onMouseEnter={(e) => { e.currentTarget.style.background = BRAND.orangeDark; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = BRAND.orange; }}
                style={{ background: BRAND.orange, color: '#fff', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.15s ease' }}
              >
                Copier le lien
              </button>
              <a
                href={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=breakeat%3A%2F%2Fevent%2F${event.id}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ background: BRAND.bgSubtle, color: BRAND.inkSoft, border: `1px solid ${BRAND.border}`, borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' }}
              >
                ⬇ Télécharger (400px)
              </a>
            </div>
          </div>
        </div>
      </Card>

      {/* Branding */}
      <Card title="🎨 Branding de l'événement">
        <form onSubmit={handleSaveBranding}>
          {brandError && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 10 }}>{brandError}</div>}
          {brandSuccess && <div style={{ color: '#16a34a', fontSize: 13, marginBottom: 10 }}>{brandSuccess}</div>}

          <div style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft }}>
              Description (affichée dans l&apos;app mobile)
            </label>
            <textarea
              placeholder="Ex : Match de Ligue 1 — Spartiates vs Olympique · Stade Vélodrome"
              value={brandDesc}
              onChange={(e) => setBrandDesc(e.target.value)}
              rows={3}
              style={{ padding: '8px 12px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 13, resize: 'vertical', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 12, marginBottom: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft }}>URL du logo</label>
              <input
                type="url"
                placeholder="https://example.com/logo-event.png"
                value={brandLogo}
                onChange={(e) => setBrandLogo(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 13, fontFamily: 'inherit' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft }}>Couleur principale</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="color"
                  value={brandColor || BRAND.orange}
                  onChange={(e) => setBrandColor(e.target.value)}
                  style={{ width: 38, height: 36, borderRadius: 6, border: `1px solid ${BRAND.border}`, cursor: 'pointer', padding: 2 }}
                />
                <input
                  type="text"
                  placeholder={BRAND.orange}
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  maxLength={7}
                  style={{ flex: 1, padding: '8px 10px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 13, fontFamily: 'monospace' }}
                />
              </div>
            </div>
          </div>

          {brandLogo && (
            <div style={{ marginBottom: 12 }}>
              <img
                src={brandLogo}
                alt="Logo preview"
                style={{ height: 40, borderRadius: 6, border: `1px solid ${BRAND.border}`, objectFit: 'contain', background: BRAND.bgSubtle, padding: 4 }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={savingBrand}
            onMouseEnter={(e) => { if (!savingBrand) e.currentTarget.style.background = BRAND.orangeDark; }}
            onMouseLeave={(e) => { if (!savingBrand) e.currentTarget.style.background = BRAND.orange; }}
            style={{
              background: savingBrand ? BRAND.grey : BRAND.orange,
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '8px 20px',
              fontWeight: 600,
              fontSize: 13,
              cursor: savingBrand ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              transition: 'background 0.15s ease',
            }}
          >
            {savingBrand ? 'Sauvegarde…' : 'Sauvegarder le branding'}
          </button>
        </form>
      </Card>


      {/* Operator Dashboard shortcut */}
      <Card title="Dashboard opérateur">
        <p style={{ color: BRAND.grey, fontSize: 14, margin: '0 0 12px' }}>
          Accédez au dashboard opérateur pour gérer les commandes en temps réel.
        </p>
        <a
          href={operatorDashboardUrl(event.id)}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'inline-block', background: BRAND.ink, color: '#fff', borderRadius: 8, padding: '10px 20px', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}
        >
          Ouvrir le dashboard →
        </a>
      </Card>
        </>
      )}

    </div>
  );
}

/** Une date ISO -> la valeur d'un champ `datetime-local`, en heure LOCALE. */
function versSaisieLocale(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`;
}

const champDate: React.CSSProperties = {
  padding: '9px 12px',
  borderRadius: 9,
  border: `1px solid ${BRAND.border}`,
  fontSize: 14,
  fontFamily: 'inherit',
  color: BRAND.ink,
};

function Shell({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: '30px 36px 56px', fontFamily: BRAND.font, color: BRAND.grey }}>{children}</div>;
}

function ErrBanner({ msg }: { msg: string }) {
  return (
    <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '12px 16px', color: '#dc2626', fontSize: 14 }}>
      {msg}
    </div>
  );
}

// ─── Stats helpers (Phase 15) ───────────────────────────────────────────────────

const EUR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });
const INT = new Intl.NumberFormat('fr-FR');

/** Integer cents → "1 234,56 €". */
function euros(cents: number): string {
  return EUR.format((cents ?? 0) / 100);
}

function intFmt(n: number): string {
  return INT.format(n ?? 0);
}

/** Lifecycle order for the per-status breakdown (matches OrderStatus enum). */
const STATUS_ORDER: OperatorOrderStatus[] = [
  'PAID',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'PICKED_UP',
  'COMPLETED',
  'CANCELLED',
  'RECOVERED',
];

const ORDER_STATUS_LABEL: Record<OperatorOrderStatus, string> = {
  PAID: 'Payée',
  ACCEPTED: 'Acceptée',
  PREPARING: 'En préparation',
  READY: 'Prête',
  PICKED_UP: 'Retirée',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
  RECOVERED: 'Récupérée',
};

const ORDER_STATUS_STYLE: Record<OperatorOrderStatus, { bg: string; color: string }> = {
  PAID: { bg: '#dbeafe', color: '#1e40af' },
  ACCEPTED: { bg: '#e0e7ff', color: '#3730a3' },
  PREPARING: { bg: '#fef3c7', color: '#92400e' },
  READY: { bg: '#d1fae5', color: '#065f46' },
  PICKED_UP: { bg: '#cffafe', color: '#155e75' },
  COMPLETED: { bg: '#dcfce7', color: '#166534' },
  CANCELLED: { bg: '#fee2e2', color: '#991b1b' },
  RECOVERED: { bg: '#f3e8ff', color: '#6b21a8' },
};

function StatTile({ label, value, sub, accent = false }: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      style={{
        background: accent ? BRAND.orangeTint : BRAND.bgSubtle,
        border: `1px solid ${accent ? BRAND.orangeSoft : BRAND.border}`,
        borderRadius: 10,
        padding: '14px 16px',
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3, color: accent ? BRAND.orange : BRAND.grey, marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 600, color: accent ? BRAND.orange : BRAND.ink, lineHeight: 1.1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 11, color: BRAND.grey, marginTop: 5 }}>{sub}</div>}
    </div>
  );
}

const slotLbl: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: BRAND.inkSoft, marginBottom: 4 };
const slotInp: React.CSSProperties = { width: '100%', padding: '7px 10px', borderRadius: 6, border: `1px solid ${BRAND.border}`, fontSize: 13, boxSizing: 'border-box', fontFamily: 'inherit' };

