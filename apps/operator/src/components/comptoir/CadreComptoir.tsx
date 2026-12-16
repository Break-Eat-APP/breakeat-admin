'use client';

import type { CSSProperties, ReactNode } from 'react';
import { BRAND, BreakEatLogo } from '@break-eat/brand';

/**
 * Le cadre des pages du TÉLÉPHONE DU COMPTOIR (16/12/2026, ADR-0030) : pensé
 * pour un téléphone tenu d'une main derrière une buvette — gros caractères,
 * gros boutons, une seule chose à faire par écran.
 */
export function CadreComptoir({ lieu, nom, children }: { lieu?: string | null; nom?: string | null; children: ReactNode }) {
  return (
    <main style={{ minHeight: '100vh', background: BRAND.bg, fontFamily: BRAND.font, color: BRAND.ink, padding: '18px 16px 32px' }}>
      <div style={{ maxWidth: 460, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BreakEatLogo size={28} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: -0.2 }}>Comptoir VOLT</div>
            {lieu ? (
              <div style={{ fontSize: 12.5, color: BRAND.grey, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {lieu}
                {nom ? ` · ${nom}` : ''}
              </div>
            ) : null}
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}

export const carte: CSSProperties = {
  background: '#fff',
  borderRadius: 20,
  boxShadow: BRAND.shadowSoft,
  padding: 20,
  display: 'grid',
  gap: 14,
};

export const boutonPrincipal: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  width: '100%',
  padding: '16px 18px',
  borderRadius: 14,
  border: 'none',
  background: BRAND.orange,
  color: '#fff',
  fontSize: 18,
  fontWeight: 800,
  cursor: 'pointer',
};

export const boutonSecondaire: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  padding: '14px 16px',
  borderRadius: 14,
  border: `1.5px solid ${BRAND.border}`,
  background: '#fff',
  color: BRAND.ink,
  fontSize: 15,
  fontWeight: 700,
  cursor: 'pointer',
};

export const champ: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 14px',
  borderRadius: 12,
  border: `1.5px solid ${BRAND.border}`,
  fontSize: 16,
};

export function Erreur({ children }: { children: ReactNode }) {
  return (
    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 14, padding: 14, color: '#991b1b', fontSize: 15, fontWeight: 600 }}>
      {children}
    </div>
  );
}

/** Le grand rond vert de « c'est fait ». */
export function RondOk({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: 76,
        height: 76,
        borderRadius: '50%',
        background: '#dcfce7',
        color: '#166534',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '4px auto 0',
      }}
    >
      {children}
    </div>
  );
}

export function eclairs(n: number): string {
  return n.toLocaleString('fr-FR');
}
