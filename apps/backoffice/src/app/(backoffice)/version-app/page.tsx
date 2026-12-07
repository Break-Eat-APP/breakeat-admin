'use client';

import { useEffect, useState } from 'react';
import { BRAND } from '@break-eat/brand';

import { apiLireVersionsApp, apiReglerVersionsApp, type ReglageVersionsApp } from '@/lib/api/backoffice-client';
import { Bouton, Carte, Grille, Page, PageHeader, TitreCarte } from '@/components/ui';

/**
 * LA VERSION DE L'APP (07/12/2026, Rémi : « je pousse les mises à jour mais les
 * clients ont toujours les anciennes versions »).
 *
 * Par plateforme, deux versions NATIVES (celle de la build du store : 1.1.6,
 * pas une mise à jour à distance 1.7.x) :
 *  - minimale : en dessous, l'app se bloque sur « Mets à jour BreakEat » ;
 *  - conseillée : en dessous, l'app le propose de temps en temps.
 *
 * ⚠️ Ne régler une version minimale qu'une fois la build EN LIGNE sur le store
 * de la plateforme : sinon le client est bloqué sans rien à installer.
 */
const VIDE: ReglageVersionsApp = {
  ios: { minimale: null, conseillee: null },
  android: { minimale: null, conseillee: null },
  message: null,
};

type Plateforme = 'ios' | 'android';
const NOMS: Record<Plateforme, string> = { ios: 'iPhone (App Store)', android: 'Android (Google Play)' };

export default function VersionAppPage() {
  const [reglage, setReglage] = useState<ReglageVersionsApp>(VIDE);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [enregistre, setEnregistre] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        setReglage(await apiLireVersionsApp());
      } catch (e) {
        setErreur(e instanceof Error ? e.message : 'Chargement impossible.');
      } finally {
        setChargement(false);
      }
    })();
  }, []);

  const changer = (p: Plateforme, champ: 'minimale' | 'conseillee', valeur: string) => {
    setEnregistre('');
    setReglage((r) => ({ ...r, [p]: { ...r[p], [champ]: valeur.trim() === '' ? null : valeur } }));
  };

  const enregistrer = async () => {
    setEnvoi(true);
    setErreur('');
    setEnregistre('');
    try {
      setReglage(await apiReglerVersionsApp(reglage));
      setEnregistre('Enregistré. Les téléphones le lisent dans la minute.');
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Enregistrement impossible.');
    } finally {
      setEnvoi(false);
    }
  };

  const champ = (p: Plateforme, c: 'minimale' | 'conseillee') => (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: BRAND.ink, marginBottom: 6 }}>
        {c === 'minimale' ? 'Version minimale (bloque en dessous)' : 'Version conseillée (propose en dessous)'}
      </span>
      <input
        value={reglage[p][c] ?? ''}
        onChange={(e) => changer(p, c, e.target.value)}
        placeholder="ex. 1.1.6 — vide = aucune"
        disabled={chargement}
        style={{
          width: '100%',
          padding: '10px 12px',
          borderRadius: 10,
          border: `1px solid ${BRAND.border}`,
          fontSize: 14,
          fontFamily: 'inherit',
        }}
      />
    </label>
  );

  return (
    <Page>
      <PageHeader
        titre="Version de l'app"
        sous="Obliger ou inviter les clients à installer la dernière version de BreakEat depuis l'App Store ou Google Play."
        action={
          <Bouton onClick={() => void enregistrer()} disabled={chargement || envoi}>
            {envoi ? 'Un instant…' : 'Enregistrer'}
          </Bouton>
        }
      />

      <Carte style={{ marginBottom: 18, background: '#FFF7ED', borderColor: '#FED7AA' }}>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: BRAND.ink }}>
          <strong>Avant de régler une version minimale</strong>, vérifie que cette version est <strong>en ligne</strong> sur le
          store de la plateforme (pas seulement envoyée à la vérification) : sinon les clients sont bloqués sans rien à
          installer. Il s&apos;agit de la version de la build (1.1.6…), pas d&apos;une mise à jour à distance (1.7.x). Un client
          qui a une commande en cours peut toujours l&apos;ouvrir.
        </p>
      </Carte>

      <Grille>
        {(['ios', 'android'] as const).map((p) => (
          <Carte key={p}>
            <TitreCarte titre={NOMS[p]} />
            {champ(p, 'minimale')}
            {champ(p, 'conseillee')}
          </Carte>
        ))}
      </Grille>

      <Carte style={{ marginTop: 18 }}>
        <TitreCarte titre="Message (facultatif)" sous="Une phrase de plus sur l'écran de mise à jour, 200 caractères au plus." />
        <textarea
          value={reglage.message ?? ''}
          onChange={(e) => {
            setEnregistre('');
            setReglage((r) => ({ ...r, message: e.target.value === '' ? null : e.target.value }));
          }}
          maxLength={200}
          rows={2}
          placeholder="ex. La nouvelle carte VOLT est arrivée."
          disabled={chargement}
          style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1px solid ${BRAND.border}`, fontSize: 14, fontFamily: 'inherit' }}
        />
      </Carte>

      {erreur ? <p style={{ color: BRAND.danger, fontWeight: 600, marginTop: 14 }}>{erreur}</p> : null}
      {enregistre ? <p style={{ color: '#059669', fontWeight: 600, marginTop: 14 }}>{enregistre}</p> : null}
    </Page>
  );
}
