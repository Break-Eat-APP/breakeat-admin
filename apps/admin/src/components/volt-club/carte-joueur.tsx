'use client';

import { BRAND } from '@/lib/brand';
import { rareteDe } from '@/lib/volt-club';

/**
 * UNE CARTE DE JOUEUR VOLT CLUB (08/12/2026, ADR-0027) : format carte à
 * collectionner (3:4), photo plein cadre, nom et numéro en bas, cadre selon la
 * rareté — argent, or, reflet irisé. Dessin propre à BreakEat (cahier :
 * `brain/rewards/VOLT_CLUB.md`).
 */
export function CarteJoueur({
  nom,
  numero,
  poste,
  imageUrl,
  rarete,
  largeur = 132,
  grise,
}: {
  nom: string;
  numero?: number | null;
  poste?: string | null;
  imageUrl?: string | null;
  rarete: string;
  largeur?: number;
  /** Archivée : montrée en gris. */
  grise?: boolean;
}) {
  const r = rareteDe(rarete);
  const hauteur = Math.round((largeur * 4) / 3);
  return (
    <div
      style={{
        width: largeur,
        height: hauteur,
        padding: 4,
        borderRadius: 12,
        background: r.cadre,
        boxShadow: '0 4px 14px rgba(15,23,42,0.18)',
        filter: grise ? 'grayscale(1)' : undefined,
        opacity: grise ? 0.6 : 1,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: 9,
          overflow: 'hidden',
          background: imageUrl ? '#1f2937' : 'linear-gradient(160deg,#334155,#0f172a)',
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt={nom} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              color: 'rgba(255,255,255,0.35)',
              fontSize: largeur / 3,
              fontWeight: 800,
            }}
          >
            {numero ?? '?'}
          </div>
        )}
        {numero !== null && numero !== undefined && imageUrl ? (
          <span
            style={{
              position: 'absolute',
              top: 6,
              left: 7,
              color: '#fff',
              fontWeight: 800,
              fontSize: Math.max(12, largeur / 8),
              textShadow: '0 1px 3px rgba(0,0,0,0.6)',
            }}
          >
            {numero}
          </span>
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '18px 8px 7px',
            background: 'linear-gradient(transparent, rgba(0,0,0,0.78))',
            color: '#fff',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: Math.max(11, largeur / 11), lineHeight: 1.15 }}>{nom || 'Nom du joueur'}</div>
          <div style={{ fontSize: Math.max(9.5, largeur / 14), opacity: 0.85, display: 'flex', justifyContent: 'space-between' }}>
            <span>{poste || ' '}</span>
            <span style={{ color: rarete === 'COMMUNE' ? '#e5e7eb' : '#FFD84D', fontWeight: 700 }}>{r.libelle}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** La pastille de rareté (listes, menus). */
export function PastilleRarete({ rarete }: { rarete: string }) {
  const r = rareteDe(rarete);
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 9px',
        borderRadius: BRAND.radius.pill,
        background: r.cadre,
        color: '#1f2937',
        fontSize: 11.5,
        fontWeight: 700,
      }}
    >
      {r.libelle}
    </span>
  );
}
