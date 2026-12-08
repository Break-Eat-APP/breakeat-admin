'use client';

import { useState } from 'react';
import {
  apiCreerCarteVolt,
  apiModifierCarteVolt,
  apiRetirerCarteVolt,
  type CarteVolt,
  type CarteVoltSaisie,
  type RareteVolt,
} from '@/lib/api/admin-client';
import { BRAND } from '@/lib/brand';
import { CARTES_MAX, RARETES } from '@/lib/volt-club';
import { Bouton, Carte, TitreCarte } from '@/components/ui';
import { DeposerImage } from '@/components/depot-image';
import { CarteJoueur } from './carte-joueur';

interface Saisie {
  nom: string;
  numero: string;
  poste: string;
  imageUrl: string;
  rarete: RareteVolt;
}

const VIDE: Saisie = { nom: '', numero: '', poste: '', imageUrl: '', rarete: 'COMMUNE' };

function erreurCarte(s: Saisie): string | null {
  if (!s.nom.trim() || s.nom.trim().length > 60) return 'Le nom du joueur : de 1 à 60 caractères.';
  if (s.numero.trim() && !/^\d{1,3}$/.test(s.numero.trim())) return 'Le numéro : de 0 à 999.';
  if (s.poste.trim().length > 40) return 'Le poste : 40 caractères au plus.';
  if (s.imageUrl.trim() && !/^https:\/\/\S+$/.test(s.imageUrl.trim())) return 'La photo doit être une adresse https.';
  return null;
}

function versEnvoi(s: Saisie): CarteVoltSaisie {
  return {
    nom: s.nom.trim(),
    numero: s.numero.trim() ? Number(s.numero.trim()) : null,
    poste: s.poste.trim() || null,
    imageUrl: s.imageUrl.trim() || null,
    rarete: s.rarete,
  };
}

/**
 * LA COLLECTION DE LA SAISON (VOLT CLUB, 08/12/2026) : une carte par joueur.
 * Une carte que quelqu'un a gagnée ne se supprime pas : « Retirer » l'archive
 * (elle reste chez ceux qui l'ont, ne se gagne plus).
 */
export function CollectionVolt({
  orgId,
  venueId,
  cartes,
  onChange,
}: {
  orgId: string;
  venueId: string;
  cartes: CarteVolt[];
  onChange: () => Promise<void>;
}) {
  const [edition, setEdition] = useState<string | 'nouvelle' | null>(null);
  const [saisie, setSaisie] = useState<Saisie>(VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  const actives = cartes.filter((c) => !c.archivee);
  const archivees = cartes.filter((c) => c.archivee);

  const ouvrir = (c: CarteVolt | null) => {
    setErreur('');
    setMessage('');
    setEdition(c ? c.id : 'nouvelle');
    setSaisie(
      c
        ? { nom: c.nom, numero: c.numero === null ? '' : String(c.numero), poste: c.poste ?? '', imageUrl: c.imageUrl ?? '', rarete: c.rarete }
        : VIDE,
    );
  };

  const enregistrer = async () => {
    const e = erreurCarte(saisie);
    if (e) {
      setErreur(e);
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      if (edition === 'nouvelle') await apiCreerCarteVolt(orgId, venueId, versEnvoi(saisie));
      else if (edition) await apiModifierCarteVolt(orgId, venueId, edition, versEnvoi(saisie));
      setMessage(edition === 'nouvelle' ? `Carte de ${saisie.nom.trim()} ajoutée.` : 'Carte enregistrée.');
      setEdition(null);
      await onChange();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Enregistrement impossible');
    } finally {
      setEnvoi(false);
    }
  };

  const retirer = async (c: CarteVolt) => {
    const phrase =
      c.gagnees > 0
        ? `${c.gagnees} client(s) ont la carte de ${c.nom} : elle sera archivée (ils la gardent, elle ne se gagnera plus). Continuer ?`
        : `Supprimer la carte de ${c.nom} ? Elle sort aussi des défis.`;
    if (!window.confirm(phrase)) return;
    setEnvoi(true);
    setErreur('');
    try {
      const r = await apiRetirerCarteVolt(orgId, venueId, c.id);
      setMessage(r.archivee ? `Carte de ${c.nom} archivée.` : `Carte de ${c.nom} supprimée.`);
      if (edition === c.id) setEdition(null);
      await onChange();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Retrait impossible');
    } finally {
      setEnvoi(false);
    }
  };

  const formulaire = edition ? (
    <Carte plat style={{ background: BRAND.bgSubtle }}>
      <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <CarteJoueur
          nom={saisie.nom}
          numero={saisie.numero.trim() ? Number(saisie.numero) : null}
          poste={saisie.poste}
          imageUrl={/^https:\/\//.test(saisie.imageUrl) ? saisie.imageUrl : null}
          rarete={saisie.rarete}
          largeur={150}
        />
        <div style={{ display: 'grid', gap: 12, flex: '1 1 280px', maxWidth: 460 }}>
          <label style={{ display: 'grid', gap: 5 }}>
            <span style={libelle}>Nom du joueur</span>
            <input value={saisie.nom} maxLength={60} onChange={(e) => setSaisie({ ...saisie, nom: e.target.value })} style={champ} />
          </label>
          <div style={{ display: 'flex', gap: 10 }}>
            <label style={{ display: 'grid', gap: 5, width: 100 }}>
              <span style={libelle}>Numéro</span>
              <input
                value={saisie.numero}
                inputMode="numeric"
                maxLength={3}
                onChange={(e) => setSaisie({ ...saisie, numero: e.target.value })}
                style={champ}
              />
            </label>
            <label style={{ display: 'grid', gap: 5, flex: 1 }}>
              <span style={libelle}>Poste</span>
              <input
                value={saisie.poste}
                maxLength={40}
                placeholder="Gardien, ailier…"
                onChange={(e) => setSaisie({ ...saisie, poste: e.target.value })}
                style={champ}
              />
            </label>
          </div>
          <div style={{ display: 'grid', gap: 5 }}>
            <span style={libelle}>Rareté</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {RARETES.map((r) => (
                <button
                  key={r.rarete}
                  type="button"
                  onClick={() => setSaisie({ ...saisie, rarete: r.rarete })}
                  style={{
                    ...puce,
                    background: saisie.rarete === r.rarete ? r.cadre : '#fff',
                    borderColor: saisie.rarete === r.rarete ? 'transparent' : BRAND.border,
                  }}
                >
                  {r.libelle}
                </button>
              ))}
            </div>
          </div>
          <label style={{ display: 'grid', gap: 5 }}>
            <span style={libelle}>Photo (en hauteur)</span>
            <input
              value={saisie.imageUrl}
              placeholder="https://…"
              onChange={(e) => setSaisie({ ...saisie, imageUrl: e.target.value })}
              style={champ}
            />
            <DeposerImage orgId={orgId} usage="joueur-volt" onDepose={(url) => setSaisie((s) => ({ ...s, imageUrl: url }))} />
            <span style={{ color: BRAND.grey, fontSize: 12 }}>Tu dois avoir le droit d’utiliser la photo du joueur.</span>
          </label>
          <div style={{ display: 'flex', gap: 10 }}>
            <Bouton disabled={envoi} onClick={() => void enregistrer()}>
              {edition === 'nouvelle' ? 'Ajouter la carte' : 'Enregistrer'}
            </Bouton>
            <Bouton variante="discret" disabled={envoi} onClick={() => setEdition(null)}>
              Annuler
            </Bouton>
          </div>
        </div>
      </div>
    </Carte>
  ) : null;

  return (
    <Carte>
      <TitreCarte
        titre={`La collection — ${actives.length} carte${actives.length > 1 ? 's' : ''}`}
        sous="Une carte par joueur. Tes clients la gagnent en réussissant les missions de tes défis."
      />
      {erreur ? <p style={{ color: BRAND.danger, fontSize: 13.5, fontWeight: 600 }}>{erreur}</p> : null}
      {message ? <p style={{ color: BRAND.success, fontSize: 13.5, fontWeight: 600 }}>{message}</p> : null}
      <div style={{ display: 'grid', gap: 18 }}>
        {formulaire}
        {edition !== 'nouvelle' && actives.length < CARTES_MAX ? (
          <div>
            <Bouton onClick={() => ouvrir(null)}>Ajouter une carte</Bouton>
          </div>
        ) : null}
        {actives.length === 0 ? (
          <p style={{ color: BRAND.grey, fontSize: 13.5, margin: 0 }}>
            Aucune carte pour l’instant : commence par tes joueurs les plus connus.
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
            {actives.map((c) => (
              <div key={c.id} style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
                <CarteJoueur {...c} />
                <span style={{ fontSize: 12, color: BRAND.grey }}>
                  {c.gagnees > 0 ? `Gagnée ${c.gagnees} fois` : 'Pas encore gagnée'}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" style={lien} onClick={() => ouvrir(c)}>
                    Modifier
                  </button>
                  <button type="button" style={{ ...lien, color: BRAND.danger }} disabled={envoi} onClick={() => void retirer(c)}>
                    Retirer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {archivees.length > 0 ? (
          <details>
            <summary style={{ cursor: 'pointer', fontSize: 13, color: BRAND.inkSoft }}>
              {archivees.length} carte{archivees.length > 1 ? 's' : ''} archivée{archivees.length > 1 ? 's' : ''} (gardées par
              ceux qui les ont)
            </summary>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 12 }}>
              {archivees.map((c) => (
                <CarteJoueur key={c.id} {...c} largeur={96} grise />
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </Carte>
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
const puce: React.CSSProperties = {
  border: '1px solid',
  borderRadius: BRAND.radius.pill,
  padding: '6px 14px',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: 'inherit',
  color: '#1f2937',
};
const lien: React.CSSProperties = {
  border: 'none',
  background: 'none',
  padding: 0,
  fontSize: 12.5,
  fontWeight: 600,
  color: BRAND.inkSoft,
  cursor: 'pointer',
  fontFamily: 'inherit',
  textDecoration: 'underline',
};
