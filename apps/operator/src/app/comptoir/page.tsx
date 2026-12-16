'use client';

import { useEffect, useState } from 'react';
import { Camera, Check, Smartphone } from 'lucide-react';
import { BRAND } from '@break-eat/brand';
import {
  COMPTOIR_RETIRE,
  autoriserCeTelephone,
  infosComptoir,
  jetonComptoir,
  oublierComptoir,
  verifierComptoir,
  type InfosComptoir,
} from '@/lib/api/comptoir-client';
import { messageDErreur } from '@/lib/api/orders-client';
import { CadreComptoir, Erreur, RondOk, boutonPrincipal, boutonSecondaire, carte, champ } from '@/components/comptoir/CadreComptoir';
import { CarteComptoir } from '@/components/comptoir/CarteComptoir';
import { RecompenseComptoir } from '@/components/comptoir/RecompenseComptoir';
import { PasAutorise } from '@/components/comptoir/PasAutorise';

/**
 * LE TÉLÉPHONE DU COMPTOIR (16/12/2026, ADR-0030).
 *
 *   /comptoir?c=…  le QR « comptoir » montré par le club dans sa console :
 *                  on donne un nom à ce téléphone, il est autorisé ;
 *   /comptoir      l'accueil du téléphone autorisé : comment faire, et le
 *                  code à taper si un QR ne passe pas.
 *
 * Ensuite, l'appareil photo du téléphone ouvre directement `/c` (carte VOLT)
 * ou `/r` (récompense), qui reconnaissent ce téléphone.
 */

function lireCodeAppairage(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('c');
}

function Autoriser({ code, fini }: { code: string; fini: (i: InfosComptoir) => void }) {
  const [nom, setNom] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const envoyer = async () => {
    if (!nom.trim()) {
      setErreur('Donne un nom à ce téléphone, par exemple « Buvette Nord ».');
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      const infos = await autoriserCeTelephone(code, nom.trim());
      window.history.replaceState(null, '', '/comptoir');
      fini(infos);
    } catch (e) {
      setErreur(messageDErreur(e));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <CadreComptoir>
      <section style={carte}>
        <Smartphone size={36} color={BRAND.orange} />
        <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>Autoriser ce téléphone à valider les Éclairs</div>
        <div style={{ fontSize: 15, color: BRAND.inkSoft, lineHeight: 1.5 }}>
          Une seule fois. Ensuite, il suffit de scanner le QR du client avec l’appareil photo et de toucher « Remettre ».
        </div>
        <label style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 700, color: BRAND.inkSoft }}>
          Nom de ce téléphone
          <input
            value={nom}
            onChange={(e) => {
              setNom(e.target.value);
              setErreur('');
            }}
            maxLength={40}
            placeholder="Buvette Nord"
            style={champ}
          />
        </label>
        {erreur ? <Erreur>{erreur}</Erreur> : null}
        <button type="button" disabled={envoi} onClick={() => void envoyer()} style={boutonPrincipal}>
          {envoi ? 'Un instant…' : 'Autoriser ce téléphone'}
        </button>
        <div style={{ fontSize: 13, color: BRAND.grey, lineHeight: 1.5 }}>
          Aucun mot de passe. Le club voit ce téléphone dans sa console et peut le retirer à tout moment.
        </div>
      </section>
    </CadreComptoir>
  );
}

type Ouvert = { type: 'carte'; code: string } | { type: 'recompense'; code: string } | null;

function Accueil({ infos, nouveau }: { infos: InfosComptoir; nouveau: boolean }) {
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState('');
  const [ouvert, setOuvert] = useState<Ouvert>(null);

  if (ouvert?.type === 'carte') return <CarteComptoir scan={{ code: ouvert.code }} />;
  if (ouvert?.type === 'recompense') return <RecompenseComptoir saisie={{ code: ouvert.code }} retour={() => setOuvert(null)} />;

  const chercher = () => {
    const code = saisie.toUpperCase().replace(/[\s-]/g, '');
    if (code.length === 9) setOuvert({ type: 'carte', code });
    else if (code.length === 6) setOuvert({ type: 'recompense', code });
    else setErreur('Tape les 9 caractères de la carte, ou les 6 du code de récompense.');
  };

  return (
    <CadreComptoir lieu={infos.lieu} nom={infos.nom}>
      {nouveau ? (
        <section style={{ ...carte, textAlign: 'center' }}>
          <RondOk>
            <Check size={40} strokeWidth={2.6} />
          </RondOk>
          <div style={{ fontSize: 22, fontWeight: 800 }}>Téléphone autorisé</div>
          <div style={{ fontSize: 15, color: BRAND.inkSoft }}>
            « {infos.nom} » valide les Éclairs à {infos.lieu}.
          </div>
        </section>
      ) : null}

      <section style={carte}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Camera size={26} color={BRAND.orange} />
          <div style={{ fontSize: 19, fontWeight: 800 }}>Pour chaque client</div>
        </div>
        <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 15.5, lineHeight: 1.45, color: BRAND.ink }}>
          <li>Le client montre sa carte VOLT (ou sa récompense) dans l’app BreakEat.</li>
          <li>Ouvre l’appareil photo de ce téléphone et vise le QR code.</li>
          <li>Touche « Remettre » sous le produit que tu lui donnes : ses Éclairs sont décomptés.</li>
        </ol>
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          chercher();
        }}
        style={{ background: BRAND.bgSubtle, border: `1px solid ${BRAND.border}`, borderRadius: 14, padding: 14, display: 'grid', gap: 10 }}
      >
        <span style={{ fontSize: 13.5, fontWeight: 600, color: BRAND.inkSoft }}>
          Le QR ne passe pas ? Tape le code écrit dessous.
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={saisie}
            onChange={(e) => {
              setSaisie(e.target.value.toUpperCase());
              setErreur('');
            }}
            maxLength={13}
            placeholder="JCW DZU T4N"
            autoCapitalize="characters"
            autoComplete="off"
            style={{ ...champ, flex: 1, minWidth: 0, fontSize: 18, letterSpacing: 3, fontFamily: 'monospace' }}
          />
          <button type="submit" style={{ ...boutonSecondaire, flex: '0 0 auto' }}>
            Chercher
          </button>
        </div>
        {erreur ? <span style={{ fontSize: 13, color: '#991b1b' }}>{erreur}</span> : null}
      </form>

      <button
        type="button"
        onClick={() => {
          if (window.confirm('Ce téléphone ne pourra plus valider les Éclairs. Continuer ?')) {
            oublierComptoir();
            window.location.reload();
          }
        }}
        style={{ ...boutonSecondaire, border: 'none', background: 'transparent', color: BRAND.grey, fontSize: 13 }}
      >
        Ne plus utiliser ce téléphone au comptoir
      </button>
    </CadreComptoir>
  );
}

export default function PageComptoir() {
  const [pret, setPret] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [infos, setInfos] = useState<InfosComptoir | null>(null);
  const [nouveau, setNouveau] = useState(false);

  useEffect(() => {
    setCode(lireCodeAppairage());
    setInfos(jetonComptoir() ? infosComptoir() : null);
    setPret(true);
    if (jetonComptoir()) {
      verifierComptoir()
        .then(setInfos)
        .catch(() => undefined);
    }
    const retire = () => setInfos(null);
    window.addEventListener(COMPTOIR_RETIRE, retire);
    return () => window.removeEventListener(COMPTOIR_RETIRE, retire);
  }, []);

  if (!pret) return null;
  if (code) {
    return (
      <Autoriser
        code={code}
        fini={(i) => {
          setCode(null);
          setInfos(i);
          setNouveau(true);
        }}
      />
    );
  }
  if (infos) return <Accueil infos={infos} nouveau={nouveau} />;
  return <PasAutorise />;
}
