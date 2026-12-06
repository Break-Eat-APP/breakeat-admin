'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  apiGetProgrammeRewards,
  apiGetVenues,
  apiReglerProgrammeRewards,
  getOrgId,
  type ProgrammeRewards,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { Bouton, Carte, Grille, Kpi, Page, PageHeader, TitreCarte } from '@/components/ui';
import { EditeurPaliers } from '@/components/editeur-paliers';

/**
 * REWARDS — LE PLAN DU LIEU (05/12/2026, ADR-0021).
 *
 * Le club règle ici son programme : son nom, son barème (Éclairs par euro), et
 * s'il est ouvert. Les Éclairs se gagnent sur le total TTC des commandes passées
 * depuis BreakEat, quand la buvette marque la commande « remise » dans Flaix :
 * ni le client ni cet écran ne créditent quoi que ce soit à la main.
 *
 * Un club = un lieu : on règle le premier, comme « Mon lieu ». Depuis le
 * 06/12 (étape 2, ADR-0021 point 4 bis), les PALIERS aussi : un total
 * d'Éclairs et des produits au choix, où le client dépense ses Éclairs ;
 * l'opératrice les remet au scan du QR code (app opérateur).
 */
export default function RewardsPage() {
  const orgId = getOrgId();
  const [venueId, setVenueId] = useState<string | null>(null);
  const [venueNom, setVenueNom] = useState('');
  const [programme, setProgramme] = useState<ProgrammeRewards | null>(null);
  const [nom, setNom] = useState('');
  const [bareme, setBareme] = useState('10');
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const charger = useCallback(async () => {
    if (!orgId) return;
    setChargement(true);
    setErreur('');
    try {
      const lieux = await apiGetVenues(orgId);
      const lieu = Array.isArray(lieux) ? lieux[0] : null;
      if (!lieu) {
        setErreur('Aucun lieu pour ce club : crée-le d’abord dans « Mon lieu ».');
        return;
      }
      setVenueId(lieu.id);
      setVenueNom(lieu.name);
      const p = await apiGetProgrammeRewards(orgId, lieu.id);
      setProgramme(p);
      setNom(p.nom);
      setBareme(String(p.eclairsParEuro));
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Lecture impossible');
    } finally {
      setChargement(false);
    }
  }, [orgId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const baremeLu = Math.round(Number(bareme));
  const baremeValide = Number.isFinite(baremeLu) && baremeLu >= 1 && baremeLu <= 1000;
  const nomValide = nom.trim().length >= 1 && nom.trim().length <= 40;

  const enregistrer = async (ouvert?: boolean) => {
    if (!orgId || !venueId) return;
    if (!nomValide || !baremeValide) {
      setErreur('Un nom de 1 à 40 caractères, et un barème de 1 à 1000 Éclairs par euro.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    setMessage('');
    try {
      const p = await apiReglerProgrammeRewards(orgId, venueId, {
        nom: nom.trim(),
        eclairsParEuro: baremeLu,
        ...(ouvert !== undefined && { ouvert }),
      });
      setProgramme(p);
      setMessage(
        ouvert === true
          ? 'Programme ouvert : les commandes remises à partir de maintenant rapportent des Éclairs.'
          : ouvert === false
            ? 'Programme fermé : les commandes ne rapportent plus d’Éclairs.'
            : 'Réglages enregistrés.',
      );
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Enregistrement impossible');
    } finally {
      setEnvoi(false);
    }
  };

  const ouvertLe = programme?.ouvertLe
    ? new Date(programme.ouvertLe).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
    : null;

  return (
    <Page>
      <PageHeader
        titre="Rewards"
        sous="Le programme de fidélité de ton lieu : tes clients gagnent des Éclairs sur chaque commande récupérée."
      />

      {chargement ? (
        <p style={{ color: BRAND.grey, fontSize: 14 }}>Chargement…</p>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {erreur ? <Bandeau ton="danger">{erreur}</Bandeau> : null}
          {message ? <Bandeau ton="succes">{message}</Bandeau> : null}

          {programme ? (
            <Grille min={220}>
              <Kpi
                libelle="État"
                valeur={programme.ouvert ? 'Ouvert' : 'Fermé'}
                indice={ouvertLe ? `Depuis le ${ouvertLe}` : 'Les clients ne gagnent rien pour l’instant'}
                accent={programme.ouvert}
              />
              <Kpi libelle={`Clients — saison ${programme.saison}`} valeur={programme.clients.toLocaleString('fr-FR')} />
              <Kpi libelle="Éclairs distribués" valeur={programme.eclairsDistribues.toLocaleString('fr-FR')} />
            </Grille>
          ) : null}

          <Carte>
            <TitreCarte
              titre={`Le programme de ${venueNom || 'ton lieu'}`}
              sous="Le nom et le barème s’affichent dans l’app, sur l’écran de ton lieu."
            />
            <div style={{ display: 'grid', gap: 16, maxWidth: 520 }}>
              <label style={{ display: 'grid', gap: 5 }}>
                <span style={libelle}>Nom du programme</span>
                <input value={nom} maxLength={40} onChange={(e) => setNom(e.target.value)} style={champ} />
              </label>
              <label style={{ display: 'grid', gap: 5 }}>
                <span style={libelle}>Éclairs gagnés par euro dépensé</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={bareme}
                  onChange={(e) => setBareme(e.target.value)}
                  style={{ ...champ, maxWidth: 160 }}
                />
                <span style={{ color: BRAND.grey, fontSize: 12.5 }}>
                  {baremeValide
                    ? `Une commande de 12 € rapporte ${(12 * baremeLu).toLocaleString('fr-FR')} Éclairs.`
                    : 'Entre 1 et 1000.'}
                </span>
              </label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <Bouton variante="discret" disabled={envoi} onClick={() => void enregistrer()}>
                  Enregistrer
                </Bouton>
                {programme?.ouvert ? (
                  <Bouton variante="danger" disabled={envoi} onClick={() => void enregistrer(false)}>
                    Fermer le programme
                  </Bouton>
                ) : (
                  <Bouton disabled={envoi} onClick={() => void enregistrer(true)}>
                    Ouvrir le programme
                  </Bouton>
                )}
              </div>
            </div>
          </Carte>

          {orgId && venueId ? <EditeurPaliers orgId={orgId} venueId={venueId} bareme={programme?.eclairsParEuro ?? 10} /> : null}

          <Carte plat>
            <TitreCarte titre="Comment ça marche" />
            <ul style={{ margin: 0, paddingLeft: 18, color: BRAND.inkSoft, fontSize: 13.5, lineHeight: 1.7 }}>
              <li>Ils commandent depuis l’app BreakEat, connectés, et paient chez Flaix comme d’habitude.</li>
              <li>
                Quand ta buvette marque la commande <b>remise</b> dans Flaix, BreakEat crédite le total TTC × ton
                barème. Une commande ne rapporte qu’une fois ; une remise annulée dans Flaix reprend ses Éclairs.
              </li>
              <li>Les commandes récupérées avant l’ouverture du programme, ou pendant qu’il est fermé, ne rapportent rien.</li>
              <li>Les Éclairs se comptent par saison (1<sup>er</sup> juillet → 30 juin) : ils repartent de zéro chaque saison.</li>
              <li>
                Pour prendre un produit, le client touche <b>Utiliser</b> : les Éclairs du palier sont mis de côté
                15 minutes et un QR code s’affiche. Ton opératrice le scanne avec l’app opérateur (ou tape le code à
                6 caractères) puis touche <b>Remettre</b> : c’est seulement là que les Éclairs sont dépensés. Si elle
                refuse, ou si le QR code expire, ils reviennent au client.
              </li>
            </ul>
          </Carte>
        </div>
      )}
    </Page>
  );
}

function Bandeau({ ton, children }: { ton: 'succes' | 'danger'; children: React.ReactNode }) {
  const c = ton === 'succes' ? { bg: BRAND.successBg, fg: BRAND.success } : { bg: BRAND.dangerBg, fg: BRAND.danger };
  return (
    <div style={{ background: c.bg, color: c.fg, borderRadius: BRAND.radius.control, padding: '10px 14px', fontSize: 13.5, fontWeight: 600 }}>
      {children}
    </div>
  );
}

const libelle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: BRAND.inkSoft };
const champ: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: BRAND.radius.control,
  border: `1px solid ${BRAND.border}`,
  fontSize: 13.5,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};
