'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  apiGetVenues,
  apiGetVoltClub,
  apiReglerFondVolt,
  apiReglerReventeVolt,
  getOrgId,
  type VoltClubAdmin,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { RARETES } from '@/lib/volt-club';
import { Bouton, Carte, Grille, Kpi, TitreCarte } from '@/components/ui';
import { Bandeau } from '@/components/rewards/bandeau';
import { CollectionVolt } from '@/components/volt-club/collection-volt';
import { EditeurDefis } from '@/components/volt-club/editeur-defis';
import { ApercuCarteCollection } from '@/components/volt-club/apercu-volt';
import { DeposerImage } from '@/components/depot-image';

/**
 * VOLT CLUB — LES CARTES DE JOUEURS DU CLUB (08/12/2026, ADR-0027).
 *
 * Deux sections du module « VOLT CLUB · Rewards » (depuis le 08/12/2026 ;
 * c'était la page `/volt-club` entière) :
 * - `vue="cartes"` : la COLLECTION, une carte par joueur ;
 * - `vue="defis"` : la CONFIGURATION — les défis et leurs missions, et ce que
 *   le club rend en Éclairs pour une carte revendue.
 *
 * Le serveur calcule les cartes gagnées : rien ici ne donne une carte à un
 * client. Un club = un lieu, comme Rewards.
 */
export function ConsoleVoltClub({ vue, onOuvrirRewards }: { vue: 'cartes' | 'defis'; onOuvrirRewards: () => void }) {
  const orgId = getOrgId();
  const [venueId, setVenueId] = useState<string | null>(null);
  const [donnees, setDonnees] = useState<VoltClubAdmin | null>(null);
  const [revente, setRevente] = useState({ commune: '0', rare: '0', legendaire: '0' });
  const [fond, setFond] = useState('');
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const relire = useCallback(async (oid: string, vid: string) => {
    const d = await apiGetVoltClub(oid, vid);
    setDonnees(d);
    setRevente({ commune: String(d.revente.commune), rare: String(d.revente.rare), legendaire: String(d.revente.legendaire) });
    setFond(d.fondUrl ?? '');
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

  // Un message vaut pour la section où il est né : changer de section l'efface.
  useEffect(() => {
    setMessage('');
    setErreur('');
  }, [vue]);

  const apresChangement = useCallback(async () => {
    if (orgId && venueId) await relire(orgId, venueId);
  }, [orgId, venueId, relire]);

  /**
   * LE FOND DE LA COLLECTION (15/12/2026, Rémi : « que le club puisse mettre
   * l'image qu'il souhaite » au lieu du fond noir). Vide : retour au noir.
   */
  const enregistrerFond = async (url: string) => {
    if (!orgId || !venueId) return;
    const propre = url.trim();
    if (propre && !/^https:\/\/\S+$/.test(propre)) {
      setErreur('Le fond : une adresse https.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    setMessage('');
    try {
      await apiReglerFondVolt(orgId, venueId, propre || null);
      setMessage(propre ? 'Fond enregistré : tes clients le voient dans l’app.' : 'Fond retiré : la carte reprend le fond noir.');
      await relire(orgId, venueId);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Enregistrement impossible');
    } finally {
      setEnvoi(false);
    }
  };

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

  if (chargement) return <p style={{ color: BRAND.grey, fontSize: 14 }}>Chargement…</p>;

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {erreur ? <Bandeau ton="danger">{erreur}</Bandeau> : null}
      {message ? <Bandeau ton="succes">{message}</Bandeau> : null}

      {donnees && !donnees.programmeOuvert ? (
        <Bandeau ton="attention">
          Ton programme Rewards est fermé : personne ne gagne de carte tant qu’il ne l’est pas.{' '}
          <button type="button" onClick={onOuvrirRewards} style={lienBandeau}>
            Ouvrir le programme
          </button>
        </Bandeau>
      ) : null}

      {donnees ? (
        <Grille min={200}>
          <Kpi libelle={`Saison ${donnees.saison}`} valeur={`${actives.length} carte${actives.length > 1 ? 's' : ''}`} />
          <Kpi libelle="Défis" valeur={String(donnees.defis.length)} />
          <Kpi libelle="Cartes gagnées par tes clients" valeur={gagnees.toLocaleString('fr-FR')} accent={gagnees > 0} />
        </Grille>
      ) : null}

      {donnees && orgId && venueId && vue === 'cartes' ? (
        <Carte>
          <TitreCarte
            titre="Le fond de ta collection"
            sous="L’image derrière « VOLT CLUB » dans l’app : sur la carte de collection et en haut de l’album. Sans image, le fond reste noir."
          />
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <ApercuCarteCollection
              fondUrl={fond}
              sousTitre={`${Math.min(1, actives.length)} / ${actives.length} cartes de joueurs`}
            />
            <div style={{ flex: '1 1 280px', display: 'grid', gap: 8 }}>
              <input
                value={fond}
                maxLength={500}
                placeholder="https://… (une image en largeur)"
                onChange={(e) => setFond(e.target.value)}
                style={{ ...champ, width: '100%', maxWidth: 420 }}
              />
              <DeposerImage
                orgId={orgId}
                usage="photo-lieu"
                onDepose={(url) => setFond(url)}
                enregistrer={async (url) => {
                  await apiReglerFondVolt(orgId, venueId, url);
                  await relire(orgId, venueId);
                }}
                boutonEnregistrer="Enregistrer le fond"
              />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Bouton disabled={envoi || fond.trim() === (donnees.fondUrl ?? '')} onClick={() => void enregistrerFond(fond)}>
                  Enregistrer le fond
                </Bouton>
                {donnees.fondUrl ? (
                  <Bouton variante="discret" disabled={envoi} onClick={() => void enregistrerFond('')}>
                    Retirer le fond
                  </Bouton>
                ) : null}
              </div>
            </div>
          </div>
        </Carte>
      ) : null}

      {donnees && orgId && venueId && vue === 'cartes' ? (
        <CollectionVolt orgId={orgId} venueId={venueId} cartes={donnees.cartes} onChange={apresChangement} />
      ) : null}

      {donnees && orgId && venueId && vue === 'defis' ? (
        <>
          <EditeurDefis orgId={orgId} venueId={venueId} defis={donnees.defis} cartes={donnees.cartes} onChange={apresChangement} />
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
  );
}

const lienBandeau: React.CSSProperties = {
  background: 'none',
  border: 'none',
  padding: 0,
  color: 'inherit',
  font: 'inherit',
  textDecoration: 'underline',
  cursor: 'pointer',
};

const champ: React.CSSProperties = {
  width: 120,
  padding: '9px 12px',
  borderRadius: BRAND.radius.control,
  border: `1px solid ${BRAND.border}`,
  fontSize: 13.5,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};
