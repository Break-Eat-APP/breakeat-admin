'use client';

import { BRAND } from '@/lib/brand';

/**
 * LES APERÇUS DES IMAGES VOLT CLUB (15/12/2026) : ce que le client verra dans
 * l'app, au format de l'app (largeur d'un téléphone : 343 px), pour que le
 * club juge son image avant d'enregistrer.
 *  - le bloc d'un défi : l'image (ou le dégradé orange), le bas assombri, le nom ;
 *  - la carte de collection : l'image sous un voile sombre, « VOLT CLUB ».
 * Une adresse qui n'est pas en https ne s'affiche pas (le serveur la refuse).
 */
const enHttps = (url: string | null | undefined): string | null => {
  const u = url?.trim();
  return u && /^https:\/\/\S+$/.test(u) ? u : null;
};

export function ApercuBlocDefi({ nom, imageUrl }: { nom: string; imageUrl?: string | null }) {
  const image = enHttps(imageUrl);
  return (
    <div
      aria-label="Aperçu du bloc du défi dans l’app"
      style={{
        position: 'relative',
        width: 240,
        height: 118,
        borderRadius: 14,
        overflow: 'hidden',
        flex: '0 0 auto',
        background: image ? `#222 center / cover no-repeat url("${image}")` : BRAND.orange,
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
      }}
    >
      {!image ? (
        <span style={{ position: 'absolute', right: 14, top: 18, fontSize: 56, lineHeight: 1, color: '#FFD84D', transform: 'rotate(-8deg)' }}>
          ⚡
        </span>
      ) : null}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0) 35%, rgba(0,0,0,0.72))' }} />
      <div style={{ position: 'absolute', left: 12, right: 12, bottom: 10, color: '#fff' }}>
        <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {nom.trim() || 'Nom du défi'}
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 3 }}>Voir les missions ⌄</div>
      </div>
    </div>
  );
}

export function ApercuCarteCollection({ fondUrl, sousTitre }: { fondUrl?: string | null; sousTitre: string }) {
  const image = enHttps(fondUrl);
  return (
    <div
      aria-label="Aperçu de la carte de collection dans l’app"
      style={{
        position: 'relative',
        width: 343,
        maxWidth: '100%',
        height: 98,
        borderRadius: 16,
        overflow: 'hidden',
        background: image ? `#222 center / cover no-repeat url("${image}")` : BRAND.ink,
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
      }}
    >
      {image ? <div style={{ position: 'absolute', inset: 0, background: 'rgba(20,16,14,0.5)' }} /> : null}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 14, padding: '0 16px', color: '#fff' }}>
        <div style={{ display: 'flex' }}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                width: 34,
                height: 48,
                borderRadius: 6,
                marginLeft: i ? -16 : 0,
                background: '#2a3342',
                border: `2px solid ${i === 1 ? '#E9B84A' : '#9aa3ad'}`,
                transform: `rotate(${(i - 1) * 8}deg)`,
              }}
            />
          ))}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: 1 }}>VOLT CLUB</div>
          <div style={{ fontSize: 12.5, fontWeight: 600, opacity: 0.8 }}>{sousTitre}</div>
        </div>
        <span style={{ fontSize: 20, opacity: 0.7 }}>›</span>
      </div>
    </div>
  );
}
