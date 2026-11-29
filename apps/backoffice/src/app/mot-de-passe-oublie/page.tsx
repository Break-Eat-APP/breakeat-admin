'use client';

/**
 * « MOT DE PASSE OUBLIÉ » — console (29/11/2026).
 *
 * Rémi : « il n'y a pas de fonction si j'ai oublié mon mot de passe sur le
 * back-office et le super admin ». Le serveur avait le parcours depuis l'app
 * mobile (`password-reset.service.ts`) ; il manquait la page.
 *
 * Deux étapes : l'adresse → un code à six chiffres par e-mail (15 minutes,
 * cinq essais) ; puis le code et le nouveau mot de passe. La réponse à la
 * première étape est la même que le compte existe ou non : la page ne dit
 * jamais « adresse inconnue ». Toutes les sessions du compte tombent à la fin.
 *
 * Hors du groupe de routes protégé : la page s'ouvre sans être connecté.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BRAND, BreakEatLogo } from '@break-eat/brand';
import { apiChoisirMotDePasse, apiDemanderCode, apiReinitialisationDisponible } from '@/lib/api/backoffice-client';
import { erreurNouveauMotDePasse } from '@/lib/mot-de-passe-oublie';

type Etape = 'adresse' | 'code' | 'fini';

const champ: React.CSSProperties = {
  padding: '12px 14px',
  borderRadius: 12,
  border: `1.5px solid ${BRAND.border}`,
  fontSize: 14.5,
  color: BRAND.ink,
  background: '#fff',
  outline: 'none',
};
const libelle: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#44403c' };
const bloc: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 };

export default function MotDePasseOubliePage() {
  const [etape, setEtape] = useState<Etape>('adresse');
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');
  const [info, setInfo] = useState('');
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    apiReinitialisationDisponible()
      .then(setDisponible)
      .catch(() => setDisponible(true)); // le serveur dira lui-même s'il ne peut pas
  }, []);

  async function demander(e?: React.FormEvent) {
    e?.preventDefault();
    setEnCours(true);
    setErreur('');
    try {
      const r = await apiDemanderCode(email.trim());
      setInfo(r.message);
      setEtape('code');
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Envoi impossible pour le moment.');
    } finally {
      setEnCours(false);
    }
  }

  async function confirmer(e: React.FormEvent) {
    e.preventDefault();
    const probleme = erreurNouveauMotDePasse(code, motDePasse, confirmation);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    setEnCours(true);
    setErreur('');
    try {
      await apiChoisirMotDePasse(email.trim(), code.trim(), motDePasse);
      setEtape('fini');
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Modification impossible pour le moment.');
    } finally {
      setEnCours(false);
    }
  }

  const bouton = (texte: string, attente: string) => (
    <button
      type="submit"
      disabled={enCours}
      style={{
        background: enCours ? BRAND.orangeSoft : BRAND.orange,
        color: '#fff',
        border: 'none',
        borderRadius: 12,
        padding: '14px 0',
        fontWeight: 600,
        fontSize: 15.5,
        cursor: enCours ? 'not-allowed' : 'pointer',
        boxShadow: enCours ? 'none' : BRAND.shadowButton,
        marginTop: 4,
      }}
    >
      {enCours ? attente : texte}
    </button>
  );

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: BRAND.bg,
        fontFamily: BRAND.font,
        padding: 20,
      }}
    >
      <form
        onSubmit={etape === 'adresse' ? demander : confirmer}
        style={{
          background: '#fff',
          borderRadius: 20,
          padding: '40px 40px 28px',
          width: 420,
          maxWidth: '100%',
          border: `2px solid ${BRAND.orange}`,
          boxShadow: BRAND.shadowSoft,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <BreakEatLogo size={52} showWordmark />
          <div style={{ fontSize: 17, fontWeight: 700, color: BRAND.ink }}>Mot de passe oublié</div>
        </div>

        {disponible === false ? (
          <p style={{ margin: 0, fontSize: 14, color: BRAND.ink, lineHeight: 1.5 }}>
            La réinitialisation n’est pas disponible pour le moment. Écris à contact@breakeatapp.com.
          </p>
        ) : etape === 'adresse' ? (
          <>
            <p style={{ margin: 0, fontSize: 13.5, color: BRAND.grey, lineHeight: 1.5 }}>
              Indique l’adresse e-mail de ton compte : tu recevras un code à six chiffres, valable 15 minutes.
            </p>
            <div style={bloc}>
              <label style={libelle}>Adresse e-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                style={champ}
              />
            </div>
            {erreur ? <Erreur texte={erreur} /> : null}
            {bouton('Recevoir un code', 'Envoi…')}
          </>
        ) : etape === 'code' ? (
          <>
            <p style={{ margin: 0, fontSize: 13.5, color: BRAND.grey, lineHeight: 1.5 }}>
              {info} Pense à regarder dans les courriers indésirables.
            </p>
            <div style={bloc}>
              <label style={libelle}>Code reçu par e-mail</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                required
                style={{ ...champ, letterSpacing: 4, fontSize: 18 }}
              />
            </div>
            <div style={bloc}>
              <label style={libelle}>Nouveau mot de passe</label>
              <input
                type="password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                autoComplete="new-password"
                placeholder="8 caractères au moins"
                required
                style={champ}
              />
            </div>
            <div style={bloc}>
              <label style={libelle}>Le même, une seconde fois</label>
              <input
                type="password"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                autoComplete="new-password"
                required
                style={champ}
              />
            </div>
            {erreur ? <Erreur texte={erreur} /> : null}
            {bouton('Changer le mot de passe', 'Modification…')}
            <button
              type="button"
              disabled={enCours}
              onClick={() => void demander()}
              style={{ background: 'none', border: 'none', color: BRAND.orange, fontSize: 13, cursor: 'pointer', padding: 0 }}
            >
              Renvoyer un code
            </button>
          </>
        ) : (
          <p style={{ margin: 0, fontSize: 14, color: BRAND.ink, lineHeight: 1.5 }}>
            Mot de passe modifié. Connecte-toi avec le nouveau : il vaut aussi pour l’app BreakEat et les autres
            consoles. Les autres sessions ouvertes ont été fermées.
          </p>
        )}

        <Link href="/login" style={{ textAlign: 'center', fontSize: 13, color: BRAND.grey, marginTop: 2 }}>
          ← Retour à la connexion
        </Link>
      </form>
    </main>
  );
}

function Erreur({ texte }: { texte: string }) {
  return (
    <div
      style={{
        background: '#fef2f2',
        border: '1px solid #fca5a5',
        borderRadius: 10,
        padding: '10px 14px',
        color: '#dc2626',
        fontSize: 13,
      }}
    >
      {texte}
    </div>
  );
}
