'use client';

import { Lock } from 'lucide-react';
import { BRAND } from '@break-eat/brand';
import { CadreComptoir, boutonSecondaire, carte } from './CadreComptoir';

/**
 * Un QR VOLT ouvert sur un téléphone QUI N'EST PAS celui du comptoir — le plus
 * souvent celui du client lui-même (16/12/2026). Aucun bouton : c'est toujours
 * la buvette qui décompte. L'opératrice BreakEat garde sa connexion.
 */
export function PasAutorise({ seConnecter }: { seConnecter?: () => void }) {
  return (
    <CadreComptoir>
      <section style={{ ...carte, textAlign: 'center' }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: BRAND.bgSubtle,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto',
            color: BRAND.inkSoft,
          }}
        >
          <Lock size={28} />
        </div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>Montre ce code à la buvette</div>
        <div style={{ fontSize: 15, color: BRAND.inkSoft, lineHeight: 1.5 }}>
          C’est l’équipe de la buvette qui le scanne pour te remettre ta récompense.
        </div>
      </section>
      <div style={{ fontSize: 13.5, color: BRAND.grey, lineHeight: 1.5, textAlign: 'center' }}>
        Tu travailles à la buvette ? Ce téléphone n’est pas encore autorisé : demande au club d’afficher le QR comptoir dans sa
        console (VOLT CLUB · Rewards), et scanne-le.
      </div>
      {seConnecter ? (
        <button type="button" onClick={seConnecter} style={{ ...boutonSecondaire, border: 'none', color: BRAND.grey, fontSize: 13.5 }}>
          Opérateur BreakEat ? Se connecter
        </button>
      ) : null}
    </CadreComptoir>
  );
}
