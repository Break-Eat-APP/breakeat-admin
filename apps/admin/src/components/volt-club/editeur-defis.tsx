'use client';

import { useEffect, useState } from 'react';
import { apiReglerDefisVolt, type CarteVolt, type DefiVolt } from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import {
  BRIQUES,
  CARTES_PAR_DEFI_MAX,
  DEFIS_MAX,
  MISSIONS_MAX,
  cartesDuDefi,
  cartesPrisesAilleurs,
  erreurDefisSaisie,
  nouveauDefi,
  nouvelleMission,
  phraseMission,
  rareteDe,
  uniteDe,
  versEnvoi,
  versSaisie,
  type DefiSaisi,
  type MissionSaisie,
} from '@/lib/volt-club';
import { Bouton, Carte, TitreCarte } from '@/components/ui';
import { DeposerImage } from '@/components/depot-image';
import { ApercuBlocDefi } from './apercu-volt';

/**
 * LES DÉFIS DE LA SAISON (VOLT CLUB, 08/12/2026) : un défi = 1 à 5 MISSIONS,
 * faites dans l'ordre ; chaque mission = un objectif mesuré sur les commandes
 * et les cartes qu'elle donne ; 6 cartes au plus par défi (Rémi, 08/12). On
 * envoie la liste entière : celle d'avant est remplacée. Une carte déjà
 * gagnée par un client lui reste, même si le défi change.
 *
 * L'IMAGE DU BLOC (15/12/2026) : dans l'app, chaque défi est un grand bloc
 * arrondi à l'image du club, qu'on touche pour voir les missions. Image en
 * largeur (même dépôt que la photo du lieu) ; sans image, un dégradé orange.
 */
export function EditeurDefis({
  orgId,
  venueId,
  defis: enregistres,
  cartes,
  onChange,
}: {
  orgId: string;
  venueId: string;
  defis: DefiVolt[];
  cartes: CarteVolt[];
  onChange: () => Promise<void>;
}) {
  const [defis, setDefis] = useState<DefiSaisi[]>(() => enregistres.map(versSaisie));
  const [modifie, setModifie] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  // Relu depuis le serveur (après un enregistrement ou un changement de collection) :
  // on reprend sa version, sauf si une saisie est en cours.
  useEffect(() => {
    if (!modifie) setDefis(enregistres.map(versSaisie));
    // `modifie` volontairement hors des dépendances : seule une relecture relance.
  }, [enregistres]);

  const actives = cartes.filter((c) => !c.archivee);

  const changer = (f: (avant: DefiSaisi[]) => DefiSaisi[]) => {
    setDefis(f);
    setModifie(true);
    setMessage('');
  };
  const changerDefi = (k: number, f: (d: DefiSaisi) => DefiSaisi) => changer((av) => av.map((d) => (d.cle === k ? f(d) : d)));
  const changerMission = (kd: number, km: number, f: (m: MissionSaisie) => MissionSaisie) =>
    changerDefi(kd, (d) => ({ ...d, missions: d.missions.map((m) => (m.cle === km ? f(m) : m)) }));

  const enregistrer = async () => {
    const e = erreurDefisSaisie(defis, actives);
    if (e) {
      setErreur(e);
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      await apiReglerDefisVolt(orgId, venueId, versEnvoi(defis));
      setModifie(false);
      setMessage('Défis enregistrés : tes clients les voient dans l’app.');
      await onChange();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Enregistrement impossible');
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Carte>
      <TitreCarte
        titre="Les défis"
        sous={`Un défi a de 1 à ${MISSIONS_MAX} missions, faites dans l’ordre. Chaque mission réussie donne ses cartes ; ${CARTES_PAR_DEFI_MAX} cartes au plus par défi.`}
      />
      {actives.length === 0 ? (
        <p style={{ color: BRAND.grey, fontSize: 13.5, margin: 0 }}>Ajoute d’abord des cartes à ta collection : chaque mission en donne.</p>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {defis.map((d, i) => {
            const total = cartesDuDefi(d);
            return (
              <Carte key={d.cle} plat style={{ padding: 16, background: BRAND.bgSubtle }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
                  <span style={{ ...BRAND.sectionTitle }}>Défi {i + 1}</span>
                  <input
                    value={d.nom}
                    maxLength={60}
                    placeholder="Le défi du gardien"
                    onChange={(e) => changerDefi(d.cle, (x) => ({ ...x, nom: e.target.value }))}
                    style={{ ...champ, flex: '1 1 220px', maxWidth: 360, fontWeight: 700 }}
                  />
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: total > CARTES_PAR_DEFI_MAX ? BRAND.danger : BRAND.inkSoft }}>
                    {total} / {CARTES_PAR_DEFI_MAX} cartes
                  </span>
                  <button type="button" style={lienDanger} onClick={() => changer((av) => av.filter((x) => x.cle !== d.cle))}>
                    Supprimer le défi
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 12 }}>
                  <ApercuBlocDefi nom={d.nom} imageUrl={d.imageUrl} />
                  <div style={{ flex: '1 1 260px', display: 'grid', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: BRAND.inkSoft }}>
                      Image du bloc dans l’app <span style={{ fontWeight: 500, color: BRAND.grey }}>(facultatif, en largeur)</span>
                    </span>
                    <input
                      value={d.imageUrl ?? ''}
                      maxLength={500}
                      placeholder="https://…"
                      onChange={(e) => changerDefi(d.cle, (x) => ({ ...x, imageUrl: e.target.value }))}
                      style={{ ...champ, maxWidth: 420 }}
                    />
                    <DeposerImage
                      orgId={orgId}
                      usage="photo-lieu"
                      onDepose={(url) => changerDefi(d.cle, (x) => ({ ...x, imageUrl: url }))}
                    />
                    {d.imageUrl ? (
                      <div>
                        <button type="button" style={lienDanger} onClick={() => changerDefi(d.cle, (x) => ({ ...x, imageUrl: '' }))}>
                          Retirer l’image
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {d.missions.map((m, j) => {
                    const unite = uniteDe(m.brique);
                    const prises = cartesPrisesAilleurs(defis, m.cle);
                    return (
                      <div
                        key={m.cle}
                        style={{ background: '#fff', border: `1px solid ${BRAND.border}`, borderRadius: BRAND.radius.control, padding: 12 }}
                      >
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, fontSize: 13, color: BRAND.orange, minWidth: 74 }}>Mission {j + 1}</span>
                          <select
                            value={m.brique}
                            onChange={(e) => changerMission(d.cle, m.cle, (x) => ({ ...x, brique: e.target.value }))}
                            style={{ ...champ, width: 'auto', flex: '1 1 180px', minWidth: 0 }}
                          >
                            {BRIQUES.map((b) => (
                              <option key={b.brique} value={b.brique}>
                                {b.phrase('N')}
                              </option>
                            ))}
                          </select>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: BRAND.inkSoft }}>
                            {unite === 'euros' ? 'Montant (€)' : unite === 'matchs' ? 'Matchs' : 'Commandes'}
                            <input
                              value={m.objectif}
                              inputMode="decimal"
                              onChange={(e) => changerMission(d.cle, m.cle, (x) => ({ ...x, objectif: e.target.value }))}
                              style={{ ...champ, width: 80 }}
                            />
                          </label>
                          {d.missions.length > 1 ? (
                            <button
                              type="button"
                              style={lienDanger}
                              onClick={() => changerDefi(d.cle, (x) => ({ ...x, missions: x.missions.filter((y) => y.cle !== m.cle) }))}
                            >
                              Retirer
                            </button>
                          ) : null}
                        </div>
                        <p style={{ margin: '8px 0 6px', fontSize: 12.5, color: BRAND.grey }}>
                          Le client lit : « {phraseMission(m.brique, m.objectif)} »
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {actives.map((c) => {
                            const choisie = m.carteIds.includes(c.id);
                            const ailleurs = prises.has(c.id);
                            if (ailleurs && !choisie) return null;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() =>
                                  changerMission(d.cle, m.cle, (x) => ({
                                    ...x,
                                    carteIds: choisie ? x.carteIds.filter((id) => id !== c.id) : [...x.carteIds, c.id],
                                  }))
                                }
                                style={{
                                  ...puce,
                                  background: choisie ? rareteDe(c.rarete).cadre : '#fff',
                                  borderColor: choisie ? 'transparent' : BRAND.border,
                                  fontWeight: choisie ? 700 : 500,
                                }}
                              >
                                {c.numero !== null ? `${c.numero} · ` : ''}
                                {c.nom}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {d.missions.length < MISSIONS_MAX ? (
                    <div>
                      <button
                        type="button"
                        style={lien}
                        onClick={() => changerDefi(d.cle, (x) => ({ ...x, missions: [...x.missions, nouvelleMission()] }))}
                      >
                        + Ajouter une mission
                      </button>
                    </div>
                  ) : null}
                </div>
              </Carte>
            );
          })}

          {erreur ? <p style={{ color: BRAND.danger, fontSize: 13.5, fontWeight: 600, margin: 0 }}>{erreur}</p> : null}
          {message ? <p style={{ color: BRAND.success, fontSize: 13.5, fontWeight: 600, margin: 0 }}>{message}</p> : null}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {defis.length < DEFIS_MAX ? (
              <Bouton variante="discret" onClick={() => changer((av) => [...av, nouveauDefi()])}>
                Ajouter un défi
              </Bouton>
            ) : null}
            <Bouton disabled={envoi || !modifie} onClick={() => void enregistrer()}>
              Enregistrer les défis
            </Bouton>
          </div>
        </div>
      )}
    </Carte>
  );
}

const champ: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: BRAND.radius.control,
  border: `1px solid ${BRAND.border}`,
  fontSize: 13.5,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  background: '#fff',
};
const puce: React.CSSProperties = {
  border: '1px solid',
  borderRadius: BRAND.radius.pill,
  padding: '5px 12px',
  fontSize: 12.5,
  cursor: 'pointer',
  fontFamily: 'inherit',
  color: '#1f2937',
};
const lien: React.CSSProperties = {
  border: 'none',
  background: 'none',
  padding: 0,
  fontSize: 13,
  fontWeight: 700,
  color: BRAND.orange,
  cursor: 'pointer',
  fontFamily: 'inherit',
};
const lienDanger: React.CSSProperties = { ...lien, color: BRAND.danger, fontWeight: 600, fontSize: 12.5 };
