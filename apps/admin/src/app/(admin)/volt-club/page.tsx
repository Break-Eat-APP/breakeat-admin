'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiGetVenues, apiGetVoltClub, apiReglerReventeVolt, getOrgId, type VoltClubAdmin } from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { RARETES } from '@/lib/volt-club';
import { Bouton, Carte, Grille, Kpi, Page, PageHeader, TitreCarte } from '@/components/ui';
import { CollectionVolt } from '@/components/volt-club/collection-volt';
import { EditeurDefis } from '@/components/volt-club/editeur-defis';

/**
 * VOLT CLUB — LES CARTES DE JOUEURS DU CLUB (08/12/2026, ADR-0027).
 *
 * Le club compose sa collection (une carte par joueur), ses défis (des
 * missions mesurées sur les commandes), et ce qu'il rend en Éclairs pour une
 * carte revendue. Le serveur calcule les cartes gagnées : rien ici ne donne
 * une carte à un client. Un club = un lieu, comme « Rewards ».
 */
export default function VoltClubPage() {
  const orgId = getOrgId();
  const [venueId, setVenueId] = useState<string | null>(null);
  const [donnees, setDonnees] = useState<VoltClubAdmin | null>(null);
  const [revente, setRevente] = useState({ commune: '0', rare: '0', legendaire: '0' });
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const relire = useCallback(async (oid: string, vid: string) => {
    const d = await apiGetVoltClub(oid, vid);
    setDonnees(d);
    setRevente({ commune: String(d.revente.commune), rare: String(d.revente.rare), legendaire: String(d.revente.legendaire) });
  }, []);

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
      await relire(orgId, lieu.id);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Lecture impossible');
    } finally {
      setChargement(false);
    }
  }, [orgId, relire]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const apresChangement = useCallback(async () => {
    if (orgId && venueId) await relire(orgId, venueId);
  }, [orgId, venueId, relire]);

  const enregistrerRevente = async () => {
    if (!orgId || !venueId) return;
    const lu = {
      commune: Number(revente.commune),
      rare: Number(revente.rare),
      legendaire: Number(revente.legendaire),
    };
    if (Object.values(lu).some((v) => !Number.isInteger(v) || v < 0 || v > 100_000)) {
      setErreur('La revente : un nombre entier d’Éclairs, de 0 à 100 000.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    setMessage('');
    try {
      await apiReglerReventeVolt(orgId, venueId, lu);
      setMessage('Revente enregistrée.');
      await relire(orgId, venueId);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Enregistrement impossible');
    } finally {
      setEnvoi(false);
    }
  };

  const actives = donnees?.cartes.filter((c) => !c.archivee) ?? [];
  const gagnees = actives.reduce((t, c) => t + c.gagnees, 0);

  return (
    <Page>
      <PageHeader
        titre="VOLT CLUB"
        sous="Les cartes de tes joueurs : tes clients les gagnent en relevant tes défis, et peuvent les revendre contre des Éclairs."
      />

      {chargement ? (
        <p style={{ color: BRAND.grey, fontSize: 14 }}>Chargement…</p>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {erreur ? <Bandeau ton="danger">{erreur}</Bandeau> : null}
          {message ? <Bandeau ton="succes">{message}</Bandeau> : null}

          {donnees && !donnees.programmeOuvert ? (
            <Bandeau ton="attention">
              Ton programme Rewards est fermé : personne ne gagne de carte tant qu’il ne l’est pas.{' '}
              <Link href="/rewards" style={{ color: 'inherit' }}>
                Ouvrir le programme
              </Link>
            </Bandeau>
          ) : null}

          {donnees ? (
            <Grille min={200}>
              <Kpi libelle={`Saison ${donnees.saison}`} valeur={`${actives.length} carte${actives.length > 1 ? 's' : ''}`} />
              <Kpi libelle="Défis" valeur={String(donnees.defis.length)} />
              <Kpi libelle="Cartes gagnées par tes clients" valeur={gagnees.toLocaleString('fr-FR')} accent={gagnees > 0} />
            </Grille>
          ) : null}

          {donnees && orgId && venueId ? (
            <>
              <CollectionVolt orgId={orgId} venueId={venueId} cartes={donnees.cartes} onChange={apresChangement} />
              <EditeurDefis
                orgId={orgId}
                venueId={venueId}
                defis={donnees.defis}
                cartes={donnees.cartes}
                onChange={apresChangement}
              />
              <Carte>
                <TitreCarte
                  titre="La revente"
                  sous="Ce que tu rends en Éclairs quand un client revend une carte. 0 : tu ne la reprends pas."
                />
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  {RARETES.map((r) => {
                    const cle = r.rarete === 'COMMUNE' ? 'commune' : r.rarete === 'RARE' ? 'rare' : 'legendaire';
                    return (
                      <label key={r.rarete} style={{ display: 'grid', gap: 5 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ width: 12, height: 12, borderRadius: 3, background: r.cadre, display: 'inline-block' }} />
                          {r.libelle}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={100000}
                          step={1}
                          value={revente[cle]}
                          onChange={(e) => setRevente({ ...revente, [cle]: e.target.value })}
                          style={champ}
                        />
                      </label>
                    );
                  })}
                  <Bouton disabled={envoi} onClick={() => void enregistrerRevente()}>
                    Enregistrer
                  </Bouton>
                </div>
                <p style={{ color: BRAND.grey, fontSize: 12.5, margin: '10px 0 0' }}>
                  Une carte revendue quitte l’album du client et ne se regagne pas. Ces Éclairs ne comptent pas pour les blasons.
                </p>
              </Carte>
            </>
          ) : null}

          <Carte plat>
            <TitreCarte titre="Comment ça marche" />
            <ul style={{ margin: 0, paddingLeft: 18, color: BRAND.inkSoft, fontSize: 13.5, lineHeight: 1.7 }}>
              <li>Tu crées une carte par joueur : photo, nom, numéro, poste, rareté.</li>
              <li>
                Tu composes tes défis : chaque mission est un objectif (« commande 3 fois pendant un même match ») et les
                cartes qu’elle donne. Les missions se font dans l’ordre.
              </li>
              <li>
                Seules comptent les commandes passées depuis l’app BreakEat et marquées <b>remises</b> dans Flaix, dans ton
                lieu, cette saison (1<sup>er</sup> juillet → 30 juin). Une remise annulée ne compte plus.
              </li>
              <li>
                Une carte gagnée l’est pour de bon, même si tu changes tes défis. Une carte gagnée que tu retires est
                archivée : ceux qui l’ont la gardent.
              </li>
              <li>Pas de hasard : chaque mission donne des cartes connues d’avance.</li>
            </ul>
          </Carte>
        </div>
      )}
    </Page>
  );
}

function Bandeau({ ton, children }: { ton: 'succes' | 'danger' | 'attention'; children: React.ReactNode }) {
  const c =
    ton === 'succes'
      ? { bg: BRAND.successBg, fg: BRAND.success }
      : ton === 'attention'
        ? { bg: BRAND.warningBg, fg: BRAND.warning }
        : { bg: BRAND.dangerBg, fg: BRAND.danger };
  return (
    <div style={{ background: c.bg, color: c.fg, borderRadius: BRAND.radius.control, padding: '10px 14px', fontSize: 13.5, fontWeight: 600 }}>
      {children}
    </div>
  );
}

const champ: React.CSSProperties = {
  width: 120,
  padding: '9px 12px',
  borderRadius: BRAND.radius.control,
  border: `1px solid ${BRAND.border}`,
  fontSize: 13.5,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};
