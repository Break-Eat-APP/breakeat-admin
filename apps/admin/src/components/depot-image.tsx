'use client';

import { useEffect, useRef, useState } from 'react';
import { BRAND } from '@/lib/brand';
import { estRecadree, preparerImage, type ImagePreparee, type UsageImage } from '@/lib/preparer-image';
import { apiDeposerImage, apiDepotImagesDisponible } from '@/lib/api/admin-client';

/**
 * LE DÉPÔT D'UNE IMAGE (30/11/2026, Rémi : « ce sera mieux que des liens »).
 *
 * On choisit un fichier ; la console le recadre (photo du lieu : en largeur,
 * au format de la carte de l'app — un curseur choisit la partie gardée), le
 * réduit et le compresse, en montre l'aperçu, puis le dépose. L'adresse rendue
 * remplit le champ habituel : il reste à enregistrer, comme avant.
 *
 * Invisible tant que le dépôt n'est pas branché côté serveur : le champ
 * d'adresse reste alors la seule voie, comme avant.
 */

const bouton: React.CSSProperties = {
  border: `1px solid ${BRAND.border}`,
  background: '#fff',
  borderRadius: 6,
  padding: '6px 12px',
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
  color: BRAND.ink,
};

/** Choisir et préparer une image, sans l'envoyer (le back-office l'envoie après la création du club). */
export function ChoisirImage({
  usage,
  onPret,
  libelle = 'Choisir une image…',
}: {
  usage: UsageImage;
  onPret: (image: ImagePreparee | null) => void;
  libelle?: string;
}) {
  const entree = useRef<HTMLInputElement>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [position, setPosition] = useState(0.5);
  const [apercu, setApercu] = useState<string | null>(null);
  const [erreur, setErreur] = useState('');
  // Logo : son fond uni retiré par défaut (Rémi, 30/11/2026 : « seulement le logo »).
  const [sansFond, setSansFond] = useState(true);
  const [fondRetire, setFondRetire] = useState(false);

  useEffect(() => {
    if (!fichier) return;
    let actif = true;
    let adresse: string | null = null;
    preparerImage(fichier, usage, position, { sansFond })
      .then((p) => {
        if (!actif) return;
        setFondRetire(p.fondRetire);
        adresse = URL.createObjectURL(p.blob);
        setApercu(adresse);
        setErreur('');
        onPret(p);
      })
      .catch((e: unknown) => {
        if (!actif) return;
        setErreur(e instanceof Error ? e.message : 'Image illisible.');
        setApercu(null);
        onPret(null);
      });
    return () => {
      actif = false;
      if (adresse) URL.revokeObjectURL(adresse);
    };
    // onPret volontairement hors des dépendances : seul le fichier ou le cadrage relancent.
  }, [fichier, position, usage, sansFond]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" style={bouton} onClick={() => entree.current?.click()}>
          {libelle}
        </button>
        {fichier ? (
          <button
            type="button"
            style={{ ...bouton, color: BRAND.grey }}
            onClick={() => {
              setFichier(null);
              setApercu(null);
              onPret(null);
              if (entree.current) entree.current.value = '';
            }}
          >
            Retirer
          </button>
        ) : null}
        <input
          ref={entree}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            setPosition(0.5);
            setFichier(e.target.files?.[0] ?? null);
          }}
        />
      </div>
      {apercu ? (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <img
            src={apercu}
            alt="Aperçu"
            style={
              usage === 'photo-lieu'
                ? { width: 256, height: 160, objectFit: 'cover', borderRadius: 10, border: `1px solid ${BRAND.border}` }
                : usage === 'joueur-volt'
                  ? { width: 120, height: 160, objectFit: 'cover', borderRadius: 10, border: `1px solid ${BRAND.border}` }
                  : {
                    width: 96,
                    height: 96,
                    objectFit: 'contain',
                    borderRadius: 10,
                    border: `1px solid ${BRAND.border}`,
                    // Un damier : la transparence se voit.
                    backgroundColor: '#fff',
                    backgroundImage:
                      'linear-gradient(45deg,#eee 25%,transparent 25%,transparent 75%,#eee 75%),linear-gradient(45deg,#eee 25%,transparent 25%,transparent 75%,#eee 75%)',
                    backgroundSize: '12px 12px',
                    backgroundPosition: '0 0,6px 6px',
                  }
            }
          />
          {estRecadree(usage) ? (
            <label style={{ fontSize: 12, color: BRAND.inkSoft, display: 'flex', flexDirection: 'column', gap: 4 }}>
              Partie gardée
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
              />
            </label>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 12, color: BRAND.inkSoft, display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={sansFond} onChange={(e) => setSansFond(e.target.checked)} />
                {usage === 'produit-rewards' ? 'Retirer le fond autour du produit' : 'Retirer le fond autour du logo'}
              </label>
              {sansFond && !fondRetire ? (
                <span style={{ fontSize: 11.5, color: BRAND.grey, maxWidth: 260 }}>
                  Pas de fond uni à retirer (déjà transparent, ou fond bariolé) : le logo est gardé tel quel.
                </span>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
      {erreur ? <span style={{ fontSize: 12, color: '#b91c1c' }}>{erreur}</span> : null}
    </div>
  );
}

/** Choisir, préparer et DÉPOSER tout de suite (le club existe déjà). */
export function DeposerImage({
  orgId,
  usage,
  onDepose,
  enregistrer,
  boutonEnregistrer = 'Enregistrer le lieu',
}: {
  orgId: string;
  usage: UsageImage;
  onDepose: (url: string) => void;
  /**
   * (06/12/2026) Enregistre l'image tout de suite, sans attendre le bouton du
   * formulaire. Les Tigres de Miami : photo déposée, « Enregistrer le lieu »
   * jamais touché — l'app n'a rien reçu. Donné seulement quand la fiche existe.
   */
  enregistrer?: (url: string) => Promise<void>;
  /** Le bouton à toucher si l'enregistrement immédiat échoue (15/12/2026 : pas toujours « le lieu »). */
  boutonEnregistrer?: string;
}) {
  const [disponible, setDisponible] = useState(false);
  const [image, setImage] = useState<ImagePreparee | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');
  const [cle, setCle] = useState(0);

  useEffect(() => {
    let actif = true;
    void apiDepotImagesDisponible(orgId).then((d) => {
      if (actif) setDisponible(d);
    });
    return () => {
      actif = false;
    };
  }, [orgId]);

  if (!disponible) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
      <ChoisirImage
        key={cle}
        usage={usage}
        libelle={
          usage === 'photo-lieu' || usage === 'joueur-volt'
            ? 'Déposer une photo…'
            : usage === 'produit-rewards'
              ? 'Déposer une image…'
              : 'Déposer un logo…'
        }
        onPret={(p) => {
          setImage(p);
          setMessage('');
        }}
      />
      {image ? (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            disabled={envoi}
            style={{ ...bouton, background: BRAND.orange, color: '#fff', border: 'none' }}
            onClick={async () => {
              setEnvoi(true);
              setMessage('');
              try {
                const r = await apiDeposerImage(orgId, usage, image.blob, image.nom);
                onDepose(r.url);
                setImage(null);
                setCle((k) => k + 1);
                if (enregistrer) {
                  try {
                    await enregistrer(r.url);
                    setMessage('Photo enregistrée : elle s’affiche dans l’app.');
                  } catch (e: unknown) {
                    setMessage(
                      'Image déposée, mais pas enregistrée' +
                        (e instanceof Error ? ` (${e.message})` : '') +
                        ` : clique « ${boutonEnregistrer} ».`,
                    );
                  }
                } else {
                  setMessage('Image déposée : enregistre pour la garder.');
                }
              } catch (e: unknown) {
                setMessage(e instanceof Error ? e.message : 'Dépôt impossible.');
              } finally {
                setEnvoi(false);
              }
            }}
          >
            {envoi ? 'Envoi…' : 'Utiliser cette image'}
          </button>
          <span style={{ fontSize: 12, color: BRAND.grey }}>
            {image.largeur} × {image.hauteur} · {Math.round(image.blob.size / 1024)} Ko
          </span>
        </div>
      ) : null}
      {message ? <span style={{ fontSize: 12, color: BRAND.inkSoft }}>{message}</span> : null}
    </div>
  );
}
