import { BRAND } from '@/lib/brand';

/** Le message en tête d'une section du module « VOLT CLUB · Rewards » : réussite, alerte ou erreur. */
export function Bandeau({ ton, children }: { ton: 'succes' | 'danger' | 'attention'; children: React.ReactNode }) {
  const c =
    ton === 'succes'
      ? { bg: BRAND.successBg, fg: BRAND.success }
      : ton === 'attention'
        ? { bg: BRAND.warningBg, fg: BRAND.warning }
        : { bg: BRAND.dangerBg, fg: BRAND.danger };
  return (
    <div style={{ background: c.bg, color: c.fg, borderRadius: BRAND.radius.control, padding: '10px 14px', fontSize: 13.5, fontWeight: 600 }}>
      {children}
    </div>
  );
}
