'use client';

import { useCallback, useEffect, useState } from 'react';
import { BRAND } from '@break-eat/brand';
import {
  apiCreerBlason,
  apiImporterBlasons,
  apiListerBlasons,
  apiModifierBlason,
  apiSupprimerBlason,
  type Blason,
} from '@/lib/api/backoffice-client';
import { Carte, Page, PageHeader, TitreCarte } from '@/components/ui';
import { lireListeBlasons } from '@/lib/blasons-import';
import { classerParSport, filtrerBlasons } from '@/lib/sport-ligue';

/**
 * LES BLASONS DES CLUBS (29/11/2026, demande de Rémi : « une automatisation
 * des logos pour chaque club »).
 *
 * Chaque club adverse est saisi UNE fois : son nom, ses variantes, son logo.
 * Ensuite, chaque match contre lui reçoit son blason tout seul — à l'import
 * Flaix, à la création d'un événement, et tout de suite sur les matchs à venir
 * qui n'en ont pas. L'adversaire se lit dans le nom du match (« Gap vs Rouen »).
 * Un blason posé à la main sur un match n'est jamais remplacé.
 */
const VIDE = { nom: '', alias: '', logoUrl: '', ligue: '' };

const decouper = (texte: string) =>
  texte
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);

export default function BlasonsPage() {
  const [blasons, setBlasons] = useState<Blason[] | null>(null);
  const [form, setForm] = useState(VIDE);
  const [enEdition, setEnEdition] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  // L'import d'une liste (29/11/2026) : toute une ligue en un collage.
  const [liste, setListe] = useState('');
  const [importEnCours, setImportEnCours] = useState(false);
  const [bilanImport, setBilanImport] = useState('');
  const lecture = lireListeBlasons(liste);
  // Le classement de la bibliothèque (01/12/2026, Rémi) : par sport, puis par
  // niveau (Ligue 1, Ligue 2… ; Ligue Magnus, Division 1…). '' = tous.
  const [sportChoisi, setSportChoisi] = useState('');
  const [ligueChoisie, setLigueChoisie] = useState('');
  const [recherche, setRecherche] = useState('');
  const classement = blasons ? classerParSport(blasons) : [];
  const liguesDuSport = classement.find((s) => s.sport === sportChoisi)?.ligues ?? [];
  const visibles = blasons ? filtrerBlasons(blasons, sportChoisi, ligueChoisie, recherche) : [];

  const importer = async () => {
    if (lecture.clubs.length === 0) return;
    setImportEnCours(true);
    setBilanImport('');
    try {
      const r = await apiImporterBlasons(lecture.clubs);
      setBilanImport(
        `${r.crees} club(s) ajouté(s), ${r.modifies} mis à jour, ${r.appliques} match(s) à venir complété(s).` +
          (r.refus.length ? ` Refusés : ${r.refus.map((x) => `${x.nom} (${x.raison})`).join(' ; ')}.` : ''),
      );
      setListe('');
      await charger();
    } catch (err) {
      setBilanImport(err instanceof Error ? err.message : 'Import impossible.');
    } finally {
      setImportEnCours(false);
    }
  };

  const charger = useCallback(async () => {
    try {
      setBlasons(await apiListerBlasons());
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Chargement impossible.');
    }
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur('');
    setMessage('');
    try {
      const donnees = {
        nom: form.nom.trim(),
        alias: decouper(form.alias),
        logoUrl: form.logoUrl.trim(),
        ligue: form.ligue.trim(),
      };
      const r = enEdition ? await apiModifierBlason(enEdition, donnees) : await apiCreerBlason(donnees);
      setMessage(
        `« ${r.blason.nom} » enregistré` +
          (r.appliques > 0 ? ` : ${r.appliques} match${r.appliques > 1 ? 's' : ''} à venir complété${r.appliques > 1 ? 's' : ''}.` : '.'),
      );
      setForm(VIDE);
      setEnEdition(null);
      await charger();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setEnvoi(false);
    }
  };

  const supprimer = async (b: Blason) => {
    if (!window.confirm(`Retirer « ${b.nom} » de la bibliothèque ? Les blasons déjà posés sur des matchs restent.`)) return;
    try {
      await apiSupprimerBlason(b.id);
      await charger();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  const champ: React.CSSProperties = {
    width: '100%',
    padding: '9px 12px',
    borderRadius: 9,
    border: `1px solid ${BRAND.border}`,
    fontSize: 14,
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  };
  const libelle: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: BRAND.inkSoft, display: 'block', marginBottom: 6 };

  return (
    <Page>
      <PageHeader
        titre="Blasons des clubs"
        sous="Chaque club adverse, saisi une fois. Ses matchs reçoivent ensuite son blason tout seul : import Flaix, création d’un événement, et matchs à venir déjà en place."
      />

      <Carte>
        <TitreCarte
          titre={enEdition ? 'Modifier le club' : 'Ajouter un club'}
          sous="L’adversaire se lit dans le nom du match (« Gap vs Rouen ») : ajoute en variantes les autres façons de l’écrire."
        />
        <form onSubmit={enregistrer} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label style={libelle}>Nom du club *</label>
            <input value={form.nom} onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))} placeholder="Rouen" required style={champ} />
          </div>
          <div>
            <label style={libelle}>Variantes (séparées par des virgules)</label>
            <input
              value={form.alias}
              onChange={(e) => setForm((f) => ({ ...f, alias: e.target.value }))}
              placeholder="Dragons de Rouen, Rouen HE"
              style={champ}
            />
          </div>
          <div>
            <label style={libelle}>Ligue</label>
            <input
              value={form.ligue}
              onChange={(e) => setForm((f) => ({ ...f, ligue: e.target.value }))}
              placeholder="Ligue 1, Ligue Magnus…"
              style={champ}
            />
          </div>
          <div>
            <label style={libelle}>Logo (URL de l’image) *</label>
            <input
              value={form.logoUrl}
              onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
              placeholder="https://…/rouen.png"
              required
              style={champ}
            />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={envoi}
              style={{
                background: BRAND.orange,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 20px',
                fontWeight: 600,
                fontSize: 14,
                cursor: envoi ? 'wait' : 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {envoi ? 'Enregistrement…' : enEdition ? 'Enregistrer' : 'Ajouter'}
            </button>
            {enEdition ? (
              <button
                type="button"
                onClick={() => {
                  setEnEdition(null);
                  setForm(VIDE);
                }}
                style={{ background: 'none', border: 'none', color: BRAND.grey, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Annuler
              </button>
            ) : null}
            {message ? <span style={{ fontSize: 13, color: '#065f46' }}>{message}</span> : null}
            {erreur ? <span style={{ fontSize: 13, color: '#dc2626' }}>{erreur}</span> : null}
          </div>
        </form>
      </Carte>

      <Carte style={{ marginTop: 18 }}>
        <TitreCarte
          titre="Importer une liste"
          sous="Toute une ligue d’un coup. Une ligne par club : Ligue ; Nom ; variantes séparées par des virgules ; adresse du logo. Un club déjà présent (même nom) est mis à jour."
        />
        <textarea
          value={liste}
          onChange={(e) => setListe(e.target.value)}
          rows={8}
          placeholder={'Ligue 1 ; Le Mans FC ; Le Mans, Lemans FC ; https://…/le-mans.png\nLigue Magnus ; Rapaces de Gap ; Gap ; https://…/gap.png'}
          style={{ ...champ, fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: 12.5 }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
          <button
            type="button"
            disabled={importEnCours || lecture.clubs.length === 0}
            onClick={() => void importer()}
            style={{
              background: lecture.clubs.length === 0 ? BRAND.border : BRAND.orange,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 20px',
              fontWeight: 600,
              fontSize: 14,
              cursor: importEnCours ? 'wait' : 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {importEnCours ? 'Import…' : `Importer ${lecture.clubs.length} club(s)`}
          </button>
          {bilanImport ? <span style={{ fontSize: 13, color: BRAND.ink }}>{bilanImport}</span> : null}
        </div>
        {lecture.erreurs.length > 0 ? (
          <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 12.5, color: '#b45309' }}>
            {lecture.erreurs.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
      </Carte>

      <Carte style={{ marginTop: 18 }}>
        <TitreCarte
          titre={`La bibliothèque${blasons ? ` · ${blasons.length} club${blasons.length > 1 ? 's' : ''}` : ''}`}
          sous="Un blason posé à la main sur un match n’est jamais remplacé."
        />
        {!blasons ? (
          <p style={{ color: BRAND.grey }}>Chargement…</p>
        ) : blasons.length === 0 ? (
          <p style={{ color: BRAND.grey, margin: 0 }}>Aucun club pour l’instant.</p>
        ) : (
          <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <Pastille
              actif={sportChoisi === ''}
              onClick={() => {
                setSportChoisi('');
                setLigueChoisie('');
              }}
            >
              Tous · {blasons.length}
            </Pastille>
            {classement.map((s) => (
              <Pastille
                key={s.sport}
                actif={sportChoisi === s.sport}
                onClick={() => {
                  setSportChoisi(s.sport);
                  setLigueChoisie('');
                }}
              >
                {s.sport} · {s.nombre}
              </Pastille>
            ))}
          </div>
          {sportChoisi && liguesDuSport.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <Pastille petite actif={ligueChoisie === ''} onClick={() => setLigueChoisie('')}>
                Tous les niveaux
              </Pastille>
              {liguesDuSport.map((l) => (
                <Pastille key={l.ligue} petite actif={ligueChoisie === l.ligue} onClick={() => setLigueChoisie(l.ligue)}>
                  {l.ligue} · {l.nombre}
                </Pastille>
              ))}
            </div>
          ) : null}
          <input
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Chercher un club (nom ou variante)…"
            style={{ ...champ, marginBottom: 6 }}
          />
          {visibles.length === 0 ? (
            <p style={{ color: BRAND.grey, margin: '10px 0 0' }}>Aucun club ne correspond.</p>
          ) : null}
          {visibles.map((b, i) => (
            <div
              key={b.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '10px 0',
                borderBottom: i === visibles.length - 1 ? 'none' : `1px solid ${BRAND.border}`,
              }}
            >
              {/* Le blason entier, sans rond : comme dans l'app. */}
              <img src={b.logoUrl} alt="" width={40} height={40} loading="lazy" style={{ objectFit: 'contain' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: BRAND.ink }}>
                  {b.nom}
                  {b.ligue ? <span style={{ fontWeight: 500, color: BRAND.grey }}> · {b.ligue}</span> : null}
                </div>
                {b.alias.length > 0 ? (
                  <div style={{ fontSize: 12.5, color: BRAND.grey }}>aussi : {b.alias.join(', ')}</div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEnEdition(b.id);
                  setForm({ nom: b.nom, alias: b.alias.join(', '), logoUrl: b.logoUrl, ligue: b.ligue ?? '' });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{ background: 'none', border: `1px solid ${BRAND.border}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Modifier
              </button>
              <button
                type="button"
                onClick={() => void supprimer(b)}
                style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Retirer
              </button>
            </div>
          ))}
          </>
        )}
      </Carte>
    </Page>
  );
}

/** Un choix du filtre (sport ou niveau) : orange quand il est actif. */
function Pastille({
  actif,
  petite,
  onClick,
  children,
}: {
  actif: boolean;
  petite?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      style={{
        background: actif ? BRAND.orange : '#fff',
        color: actif ? '#fff' : BRAND.ink,
        border: `1px solid ${actif ? BRAND.orange : BRAND.border}`,
        borderRadius: 999,
        padding: petite ? '5px 12px' : '7px 14px',
        fontSize: petite ? 12.5 : 13.5,
        fontWeight: 600,
        cursor: 'pointer',
        fontFamily: 'inherit',
      }}
    >
      {children}
    </button>
  );
}
