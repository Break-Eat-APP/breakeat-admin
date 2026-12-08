'use client';

import { useEffect, useState } from 'react';
import { BRAND } from '@/lib/brand';
import { adresseSection, lireSection, SECTIONS_MODULE, type SectionModule } from '@/lib/module-rewards';
import { Page, PageHeader } from '@/components/ui';
import { ProgrammeRewards } from '@/components/rewards/programme-rewards';
import { ConsoleVoltClub } from '@/components/volt-club/console-volt-club';

/**
 * LE MODULE « VOLT CLUB · REWARDS » (08/12/2026, Rémi) — une seule entrée de
 * Configuration pour toute la fidélité du lieu, en trois sections :
 * Rewards (programme, barème, paliers), Collection des cartes, Configuration
 * VOLT CLUB (défis, missions, revente). Voir `lib/module-rewards.ts`.
 *
 * La section se lit dans l'adresse au chargement, et s'y écrit à chaque
 * changement (`replaceState` : pas une entrée d'historique par clic).
 */
export default function ModuleRewardsPage() {
  const [section, setSection] = useState<SectionModule>('rewards');

  useEffect(() => {
    setSection(lireSection(window.location.search));
  }, []);

  const ouvrir = (s: SectionModule) => {
    setSection(s);
    window.history.replaceState(null, '', adresseSection(s));
  };

  const active = SECTIONS_MODULE.find((s) => s.id === section) ?? SECTIONS_MODULE[0];

  return (
    <Page>
      <PageHeader
        titre="VOLT CLUB · Rewards"
        sous="Toute la fidélité de ton lieu au même endroit : les Éclairs et leurs paliers, puis les cartes de tes joueurs et leurs défis."
      />

      <div role="tablist" aria-label="Sections" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        {SECTIONS_MODULE.map((s) => {
          const choisie = s.id === section;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={choisie}
              onClick={() => ouvrir(s.id)}
              style={{
                borderRadius: BRAND.radius.pill,
                border: `1px solid ${choisie ? BRAND.orange : BRAND.border}`,
                background: choisie ? BRAND.orange : '#fff',
                color: choisie ? '#fff' : BRAND.inkSoft,
                padding: '9px 18px',
                fontSize: 13.5,
                fontWeight: 700,
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              {s.libelle}
            </button>
          );
        })}
      </div>
      <p style={{ color: BRAND.grey, fontSize: 13.5, margin: '0 0 18px', maxWidth: 680 }}>{active.sous}</p>

      {section === 'rewards' ? <ProgrammeRewards /> : null}
      {section !== 'rewards' ? (
        <ConsoleVoltClub vue={section === 'cartes' ? 'cartes' : 'defis'} onOuvrirRewards={() => ouvrir('rewards')} />
      ) : null}
    </Page>
  );
}
