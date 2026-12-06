'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiGetPaliersRewards, apiReglerPaliersRewards, type PalierRewards } from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { Bouton, Carte, TitreCarte } from '@/components/ui';
import { DeposerImage } from '@/components/depot-image';

const PALIERS_MAX = 12;
const PRODUITS_MAX = 6;
const COULEUR_PAR_DEFAUT = '#F97316';

/** Un palier tel qu'on le tape : le seuil reste du texte tant qu'on écrit. */
interface PalierSaisi {
  cle: number;
  eclairs: string;
  nom: string;
  couleur: string;
  blasonUrl: string;
  produits: { cle: number; nom: string; imageUrl: string }[];
}

let compteur = 0;
const cle = () => ++compteur;

function versSaisie(p: PalierRewards): PalierSaisi {
  return {
    cle: cle(),
    eclairs: String(p.eclairs),
    nom: p.nom,
    couleur: p.couleur || COULEUR_PAR_DEFAUT,
    blasonUrl: p.blasonUrl ?? '',
    produits: p.produits.map((pr) => ({ cle: cle(), nom: pr.nom, imageUrl: pr.imageUrl ?? '' })),
  };
}

/** Le message à montrer avant d'envoyer, ou null : le serveur revérifie tout. */
export function erreurSaisie(paliers: PalierSaisi[]): string | null {
  const seuils = new Set<number>();
  for (const p of paliers) {
    const e = Number(p.eclairs);
    if (!Number.isInteger(e) || e < 1 || e > 1_000_000) return 'Chaque palier vaut de 1 à 1 000 000 Éclairs.';
    if (seuils.has(e)) return `Deux paliers à ${e} Éclairs : un seuil par palier.`;
    seuils.add(e);
    if (!p.nom.trim()) return 'Chaque palier a un nom.';
    const produits = p.produits.filter((pr) => pr.nom.trim());
    if (produits.length === 0) return `Le palier « ${p.nom.trim()} » n’a aucun produit.`;
    if (p.blasonUrl && !/^https:\/\/\S+$/.test(p.blasonUrl)) return 'L’image d’un blason doit être une adresse https.';
    if (p.produits.some((pr) => pr.imageUrl && !/^https:\/\/\S+$/.test(pr.imageUrl))) {
      return 'L’image d’un produit doit être une adresse https.';
    }
  }
  return null;
}

/**
 * LES PALIERS DU LIEU (06/12/2026, ADR-0021 point 4 bis) : un total d'Éclairs
 * et 1 à 6 produits au choix chacun. Le client dépense les Éclairs d'un palier
 * quand il prend un de ses produits, ou attend un palier plus haut. On envoie
 * la liste entière : celle d'avant est remplacée.
 */
export function EditeurPaliers({ orgId, venueId, bareme }: { orgId: string; venueId: string; bareme: number }) {
  const [paliers, setPaliers] = useState<PalierSaisi[]>([]);
  const [proposes, setProposes] = useState<PalierRewards[]>([]);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [modifie, setModifie] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const r = await apiGetPaliersRewards(orgId, venueId);
      setPaliers(r.paliers.map(versSaisie));
      setProposes(r.proposes);
      setModifie(false);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Lecture des paliers impossible');
    } finally {
      setChargement(false);
    }
  }, [orgId, venueId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const changer = (f: (avant: PalierSaisi[]) => PalierSaisi[]) => {
    setPaliers(f);
    setModifie(true);
    setMessage('');
  };
  const changerPalier = (k: number, f: (p: PalierSaisi) => PalierSaisi) =>
    changer((avant) => avant.map((p) => (p.cle === k ? f(p) : p)));

  const enregistrer = async () => {
    const e = erreurSaisie(paliers);
    if (e) {
      setErreur(e);
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      const r = await apiReglerPaliersRewards(
        orgId,
        venueId,
        paliers.map((p) => ({
          eclairs: Number(p.eclairs),
          nom: p.nom.trim(),
          couleur: p.couleur,
          blasonUrl: p.blasonUrl.trim() || null,
          produits: p.produits
            .filter((pr) => pr.nom.trim())
            .map((pr) => ({ nom: pr.nom.trim(), imageUrl: pr.imageUrl.trim() || null })),
        })),
      );
      setPaliers(r.paliers.map(versSaisie));
      setModifie(false);
      setMessage('Paliers enregistrés : ils s’affichent dans l’app, sur l’écran de ton lieu.');
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Enregistrement impossible');
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Carte>
      <TitreCarte
        titre="Les paliers"
        sous="Tes clients dépensent leurs Éclairs quand ils veulent : dès qu’ils ont assez pour un palier, ils choisissent un de ses produits, ou attendent un palier plus haut."
      />
      {chargement ? (
        <p style={{ color: BRAND.grey, fontSize: 13.5 }}>Chargement…</p>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {erreur ? <p style={{ margin: 0, color: BRAND.danger, fontSize: 13.5, fontWeight: 600 }}>{erreur}</p> : null}
          {message ? <p style={{ margin: 0, color: BRAND.success, fontSize: 13.5, fontWeight: 600 }}>{message}</p> : null}

          {paliers.length === 0 ? (
            <div style={{ display: 'grid', gap: 10, padding: 16, borderRadius: BRAND.radius.control, background: BRAND.orangeTint }}>
              <span style={{ fontSize: 13.5, color: BRAND.inkSoft }}>
                Aucun palier pour l’instant : tes clients voient leurs Éclairs mais n’ont rien à prendre. Pars des paliers
                types (calés sur ce que rendent les grands programmes, ≈ 10 % au prix de vente) et adapte-les à ta carte.
              </span>
              <div>
                <Bouton onClick={() => changer(() => proposes.map(versSaisie))}>Partir des paliers types</Bouton>
              </div>
            </div>
          ) : null}

          {paliers.map((p) => {
            const seuil = Number(p.eclairs);
            const depense = Number.isFinite(seuil) && bareme > 0 ? Math.ceil(seuil / bareme) : null;
            return (
              <div
                key={p.cle}
                style={{
                  border: `1px solid ${BRAND.border}`,
                  borderLeft: `6px solid ${p.couleur}`,
                  borderRadius: BRAND.radius.control,
                  padding: 14,
                  display: 'grid',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <label style={{ display: 'grid', gap: 4 }}>
                    <span style={libelle}>Éclairs</span>
                    <input
                      type="number"
                      min={1}
                      step={10}
                      value={p.eclairs}
                      onChange={(e) => changerPalier(p.cle, (x) => ({ ...x, eclairs: e.target.value }))}
                      style={{ ...champ, width: 110 }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, flex: '1 1 180px' }}>
                    <span style={libelle}>Nom du palier</span>
                    <input
                      value={p.nom}
                      maxLength={40}
                      onChange={(e) => changerPalier(p.cle, (x) => ({ ...x, nom: e.target.value }))}
                      style={champ}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4 }}>
                    <span style={libelle}>Couleur</span>
                    <input
                      type="color"
                      value={p.couleur}
                      onChange={(e) => changerPalier(p.cle, (x) => ({ ...x, couleur: e.target.value.toUpperCase() }))}
                      style={{ width: 48, height: 36, padding: 2, border: `1px solid ${BRAND.border}`, borderRadius: 8 }}
                    />
                  </label>
                  <Bouton variante="discret" onClick={() => changer((avant) => avant.filter((x) => x.cle !== p.cle))}>
                    Retirer le palier
                  </Bouton>
                </div>
                {depense ? (
                  <span style={{ fontSize: 12, color: BRAND.grey }}>
                    Atteint après environ {depense.toLocaleString('fr-FR')} € de commandes.
                  </span>
                ) : null}
                {/* LE BLASON DU PALIER (06/12/2026, Rémi) : le client le gagne en
                    atteignant le palier, et le garde. Sans image, l'app montre un
                    blason aux couleurs du palier. */}
                <div style={{ display: 'grid', gap: 6, padding: 10, background: '#f8f5f2', borderRadius: 10 }}>
                  <span style={libelle}>Blason gagné à ce palier (facultatif)</span>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    {p.blasonUrl ? (
                      <img src={p.blasonUrl} alt="" style={{ width: 56, height: 56, objectFit: 'contain' }} />
                    ) : null}
                    <input
                      value={p.blasonUrl}
                      placeholder="https://…/blason.png"
                      onChange={(ev) => changerPalier(p.cle, (x) => ({ ...x, blasonUrl: ev.target.value }))}
                      style={{ ...champ, flex: 1, minWidth: 200 }}
                    />
                    {p.blasonUrl ? (
                      <Bouton variante="discret" onClick={() => changerPalier(p.cle, (x) => ({ ...x, blasonUrl: '' }))}>
                        Retirer le blason
                      </Bouton>
                    ) : null}
                  </div>
                  <DeposerImage
                    orgId={orgId}
                    usage="produit-rewards"
                    onDepose={(url) => changerPalier(p.cle, (x) => ({ ...x, blasonUrl: url }))}
                  />
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {p.produits.map((pr) => (
                    <div key={pr.cle} style={{ display: 'grid', gap: 6, paddingLeft: 10, borderLeft: `2px solid ${BRAND.border}` }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        {pr.imageUrl ? (
                          <img src={pr.imageUrl} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                        ) : null}
                        <input
                          value={pr.nom}
                          maxLength={60}
                          placeholder="Produit offert (ex. Café)"
                          onChange={(e) =>
                            changerPalier(p.cle, (x) => ({
                              ...x,
                              produits: x.produits.map((y) => (y.cle === pr.cle ? { ...y, nom: e.target.value } : y)),
                            }))
                          }
                          style={{ ...champ, flex: '1 1 160px', width: 'auto' }}
                        />
                        <input
                          value={pr.imageUrl}
                          placeholder="Image (https://…), facultatif"
                          onChange={(e) =>
                            changerPalier(p.cle, (x) => ({
                              ...x,
                              produits: x.produits.map((y) => (y.cle === pr.cle ? { ...y, imageUrl: e.target.value } : y)),
                            }))
                          }
                          style={{ ...champ, flex: '1 1 200px', width: 'auto' }}
                        />
                        <button
                          type="button"
                          style={lienDiscret}
                          onClick={() =>
                            changerPalier(p.cle, (x) => ({ ...x, produits: x.produits.filter((y) => y.cle !== pr.cle) }))
                          }
                        >
                          Retirer
                        </button>
                      </div>
                      <DeposerImage
                        orgId={orgId}
                        usage="produit-rewards"
                        onDepose={(url) =>
                          changerPalier(p.cle, (x) => ({
                            ...x,
                            produits: x.produits.map((y) => (y.cle === pr.cle ? { ...y, imageUrl: url } : y)),
                          }))
                        }
                      />
                    </div>
                  ))}
                  {p.produits.length < PRODUITS_MAX ? (
                    <div>
                      <button
                        type="button"
                        style={lienDiscret}
                        onClick={() =>
                          changerPalier(p.cle, (x) => ({ ...x, produits: [...x.produits, { cle: cle(), nom: '', imageUrl: '' }] }))
                        }
                      >
                        + Ajouter un produit au choix
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {paliers.length < PALIERS_MAX ? (
              <Bouton
                variante="discret"
                onClick={() => {
                  const haut = Math.max(0, ...paliers.map((p) => Number(p.eclairs) || 0));
                  changer((avant) => [
                    ...avant,
                    { cle: cle(), eclairs: String(haut + 100), nom: '', couleur: COULEUR_PAR_DEFAUT, blasonUrl: '', produits: [{ cle: cle(), nom: '', imageUrl: '' }] },
                  ]);
                }}
              >
                + Ajouter un palier
              </Bouton>
            ) : null}
            <Bouton disabled={envoi || !modifie} onClick={() => void enregistrer()}>
              Enregistrer les paliers
            </Bouton>
            {modifie ? (
              <button type="button" style={lienDiscret} onClick={() => void charger()}>
                Annuler les changements
              </button>
            ) : null}
          </div>
        </div>
      )}
    </Carte>
  );
}

const libelle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: BRAND.inkSoft };
const champ: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: BRAND.radius.control,
  border: `1px solid ${BRAND.border}`,
  fontSize: 13.5,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};
const lienDiscret: React.CSSProperties = {
  background: 'none',
  border: 'none',
  padding: 0,
  color: BRAND.orange,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
};
