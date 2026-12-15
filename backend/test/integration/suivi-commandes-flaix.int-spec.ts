/**
 * LE SUIVI DES COMMANDES FLAIX, EN BASE (24/11/2026) : « Ta commande est
 * prête » et la Live Activity, sur une VRAIE base.
 *
 * Remplace les tests de la version en mémoire : mêmes promesses (une seule
 * notification, 3 essais au plus, rien au-delà de 12 h), plus celles de la
 * Live Activity et de la persistance.
 */
import { LiveActivityStatus } from '@prisma/client';
import { SurveillanceCommandesFlaixService } from '../../src/modules/flaix/surveillance-commandes-flaix.service';
import type { CommandeFlaix } from '../../src/modules/flaix/commandes-client-flaix.service';
import { monterServices, unique } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

// L'HEURE DU TEST SUIT L'HORLOGE (25/11/2026). Une date fixe passait en local
// le 24 au soir et échouait en CI le lendemain : la base pose « prochaine
// lecture » à son propre `now()`, qui dépassait alors cette date fixe, et
// aucune commande n'était due. Une minute dans le futur : toujours due.
const T0 = new Date(Date.now() + 60_000);
const plus = (ms: number) => new Date(T0.getTime() + ms);

function commande(p: Partial<CommandeFlaix> = {}): CommandeFlaix {
  return {
    id: unique('jeton').replace(/[^A-Za-z0-9_-]/g, ''),
    numero: '1003',
    passeeLe: T0.toISOString(),
    lieu: 'Guillaume Stadium',
    ville: 'Lyon',
    evenement: 'U2',
    pointDeRetrait: 'Burger king',
    retraitPrevu: null,
    retraitAffiche: null,
    lignes: [],
    totalTtc: 14.87,
    devise: 'EUR',
    etat: 'queued',
    etatLibelle: 'En attente',
    etatDetail: null,
    prete: false,
    enCours: true,
    lienSuivi: null,
    lienRecu: null,
    ...p,
  };
}

decrire('suivi des commandes Flaix (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  let etats: Record<string, string | null>;
  let envois: number;
  /** Les notifications parties (« prête en avance », 15/12/2026). */
  let messages: { title: string; body: string }[];
  /** L'heure affichée par Flaix (`pickup_str`), par jeton. */
  let affiches: Record<string, string | null>;
  let reussite: boolean;
  let apns: { token: string; event: string; status: string }[];
  let apnsEnPanne: boolean;
  /** Des jetons dont l'envoi échoue toujours (revue Codex du 30/11/2026). */
  let jetonsEnPanne: Set<string>;

  const lireEtat = async (jeton: string) =>
    etats[jeton] == null
      ? null
      : { etat: etats[jeton] as string, libelle: null, detail: null, retraitAffiche: affiches[jeton] ?? null };
  const service = () =>
    new SurveillanceCommandesFlaixService(
      s.prisma,
      { lireEtat } as never,
      {
        send: async (msgs: { title: string; body: string }[]) => {
          envois += msgs.length;
          messages.push(...msgs.map((m) => ({ title: m.title, body: m.body })));
          return { sent: reussite ? msgs.length : 0, invalidTokens: [] };
        },
      } as never,
      { tokensForUsers: async () => ['ExponentPushToken[x]'], purgeInvalid: async () => undefined } as never,
      {
        sendLiveActivityUpdate: async (token: string, event: string, etat: { status: string }) => {
          if (apnsEnPanne || jetonsEnPanne.has(token)) {
            return { ok: false, status: 503, reason: 'ServiceUnavailable', tokenInvalid: false };
          }
          apns.push({ token, event, status: etat.status });
          return { ok: true, status: 200, tokenInvalid: false };
        },
      } as never,
    );

  let userId: string;
  beforeEach(async () => {
    etats = {};
    envois = 0;
    messages = [];
    affiches = {};
    reussite = true;
    apns = [];
    apnsEnPanne = false;
    jetonsEnPanne = new Set();
    userId = (
      await s.prisma.user.create({
        data: { email: `${unique('client')}@test.fr`, passwordHash: 'x', displayName: 'Client' },
      })
    ).id;
  });
  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  const suivi = (jeton: string) => s.prisma.suiviCommandeFlaix.findUniqueOrThrow({ where: { jeton } });

  it('suit une commande en cours, une seule fois, et garde une commande prête sans la réannoncer', async () => {
    const svc = service();
    const enCours = commande();
    const prete = commande({ etat: 'ready', prete: true });
    const finie = commande({ enCours: false, etat: 'delivered' });
    await svc.surveiller(userId, [enCours, prete, finie]);
    await svc.surveiller(userId, [enCours]);

    // La commande déjà récupérée est retenue aussi (30/11/2026) : close, mais
    // notable — sinon ni « Note ta commande » ni le rappel ne s'ouvraient.
    expect(await s.prisma.suiviCommandeFlaix.count({ where: { userId } })).toBe(3);
    expect((await suivi(prete.id)).preteAnnoncee).toBe(true);
    const f = await suivi(finie.id);
    expect(f.termine).toBe(true);
    expect(f.remiseLe).not.toBeNull();
  });

  it('une remise vue seulement dans la liste ouvre la note et le rappel, 10 min après', async () => {
    const svc = service();
    const finie = commande({ enCours: false, etat: 'delivered' });
    await svc.surveiller(userId, [finie], T0);

    const notables = await svc.mesSuivis(userId, T0);
    expect(notables.find((x) => x.id === finie.id)?.notable).toBe(true);

    // La base est partagée entre les tests : on juge CETTE commande.
    expect((await suivi(finie.id)).relanceNoteLe).toBeNull();
    await svc.relancerNotes(plus(11 * 60_000));
    expect(envois).toBeGreaterThan(0);
    expect((await suivi(finie.id)).relanceNoteLe).not.toBeNull();
  });

  it('remise en arrière dans Flaix après « récupérée » : le suivi reprend, la remise est oubliée', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    etats[c.id] = 'delivered';
    await svc.tourner(T0);
    expect((await suivi(c.id)).termine).toBe(true);

    // L'opérateur la remet en préparation : la liste de Flaix le dit.
    await svc.surveiller(userId, [{ ...c, etat: 'preparing', enCours: true }]);
    let l = await suivi(c.id);
    expect(l).toMatchObject({ termine: false, etat: 'preparing', remiseLe: null, relanceNoteLe: null });

    // Et le suivi relit Flaix de nouveau : prête, puis remise pour de bon.
    etats[c.id] = 'ready';
    await svc.tourner(plus(60_000));
    expect((await suivi(c.id)).etat).toBe('ready');
    etats[c.id] = 'delivered';
    await svc.tourner(plus(10 * 60_000));
    l = await suivi(c.id);
    expect(l.termine).toBe(true);
    expect(l.remiseLe).not.toBeNull();
  });

  it('la fenêtre de 24 h est celle de la commande, sans date future (audit Codex du 30/11/2026)', async () => {
    const svc = service();
    const ancienne = commande({ enCours: false, etat: 'delivered', passeeLe: plus(-25 * 3600_000).toISOString() });
    const future = commande({ enCours: false, etat: 'delivered', passeeLe: plus(3600_000).toISOString() });
    const horlogeEnAvance = commande({ enCours: false, etat: 'delivered', passeeLe: plus(2 * 60_000).toISOString() });
    await svc.surveiller(userId, [ancienne, future, horlogeEnAvance], T0);
    const jetons = (await s.prisma.suiviCommandeFlaix.findMany({ where: { userId } })).map((x) => x.jeton);
    expect(jetons).toEqual([horlogeEnAvance.id]);
  });

  it('« prête en avance » : trois lieux, chacun son point de retrait et son avance (Rémi, 15/12/2026)', async () => {
    const svc = service();
    const iso = (ms: number) => plus(ms).toISOString();
    // Dôme : promise dans 20 min, prête tout de suite → 20 min d'avance.
    const dome = commande({ numero: '1042', lieu: 'Le Dôme', pointDeRetrait: 'Tribune Nord', retraitPrevu: iso(20 * 60_000) });
    // Arena : promise dans 2 min → sous le seuil, message habituel.
    const arena = commande({ numero: '2001', lieu: 'Arena', pointDeRetrait: 'Buvette L', retraitPrevu: iso(2 * 60_000) });
    // Spartiates : sans heure promise, sans point de retrait → message habituel.
    const sparte = commande({ numero: '87', lieu: 'Patinoire', pointDeRetrait: null });
    await svc.surveiller(userId, [dome, arena, sparte]);
    for (const c of [dome, arena, sparte]) etats[c.id] = 'ready';
    await svc.tourner(T0);

    const pour = (numero: string) => messages.find((m) => m.body.includes(`n° ${numero} `));
    expect(pour('1042')).toEqual({
      title: 'Ta commande est prête, 20 min en avance ⚡',
      body: 'La buvette a été plus rapide que prévu. Commande n° 1042 — à récupérer au point de retrait Tribune Nord.',
    });
    expect(pour('2001')).toEqual({
      title: 'Ta commande est prête',
      body: 'Commande n° 2001 — à récupérer au point de retrait Buvette L.',
    });
    expect(pour('87')).toEqual({ title: 'Ta commande est prête', body: 'Commande n° 87 — à récupérer au point de retrait.' });
    // Gardée pour le ticket : l'heure vue « prête » et l'avance.
    expect(await suivi(dome.id)).toMatchObject({ preteLe: T0, avanceMinutes: 20 });
    expect((await suivi(arena.id)).avanceMinutes).toBeNull();
  });

  it('« prête en avance » : une heure REPOUSSÉE par Flaix avant « prête » ne gonfle pas l’avance', async () => {
    const svc = service();
    // Promise dans 10 min ; Flaix affiche ensuite une heure 30 min plus tard.
    const c = commande({ retraitPrevu: plus(10 * 60_000).toISOString() });
    await svc.surveiller(userId, [c]);
    etats[c.id] = 'preparing';
    const heure = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
    affiches[c.id] = heure.format(plus(40 * 60_000));
    await svc.tourner(T0);
    etats[c.id] = 'ready';
    affiches[c.id] = heure.format(plus(60_000)); // à « prête », Flaix peut afficher l'heure du moment
    await svc.tourner(plus(60_000));
    // Référence = la plus tôt (promise, 10 min) ; vue prête 1 min après T0 → 9 min.
    expect(messages[0].title).toBe('Ta commande est prête, 9 min en avance ⚡');
    expect((await suivi(c.id)).avanceMinutes).toBe(9);
  });

  it('« prête » par erreur, remise en préparation, puis vraiment prête : prévenu deux fois (audit Codex du 30/11/2026)', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    etats[c.id] = 'ready';
    await svc.tourner(T0);
    expect(envois).toBe(1);
    expect((await suivi(c.id)).preteAnnoncee).toBe(true);

    // L'opérateur Flaix se reprend : retour en préparation, rythme rapide.
    etats[c.id] = 'preparing';
    await svc.tourner(plus(60_000));
    let l = await suivi(c.id);
    expect(l).toMatchObject({ etat: 'preparing', preteAnnoncee: false, essaisAnnonce: 0 });
    expect(l.prochaineLecture.getTime()).toBe(plus(75_000).getTime());

    // Vraiment prête : une seconde notification.
    etats[c.id] = 'ready';
    await svc.tourner(plus(75_000));
    l = await suivi(c.id);
    expect(envois).toBe(2);
    expect(l.preteAnnoncee).toBe(true);

    // Un mot inconnu après « prête » ne rouvre rien.
    etats[c.id] = 'mot_inconnu';
    await svc.tourner(plus(135_000));
    expect((await suivi(c.id)).preteAnnoncee).toBe(true);
  });

  it('annonce « prête » une fois, passe au rythme lent, puis clôt à la remise avec la Live Activity', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    await svc.enregistrerActivite({ userId, jeton: c.id, activityId: 'act-1', pushToken: 'ab'.repeat(32) });

    etats[c.id] = 'preparing';
    await svc.tourner(T0);
    expect(apns).toEqual([{ token: 'ab'.repeat(32), event: 'update', status: 'PREPARING' }]);

    etats[c.id] = 'ready';
    await svc.tourner(plus(15_000));
    let l = await suivi(c.id);
    expect(envois).toBe(1);
    expect(l.preteAnnoncee).toBe(true);
    expect(l.prochaineLecture.getTime()).toBe(plus(75_000).getTime());

    // Pas encore l'heure : rien n'est relu.
    await svc.tourner(plus(30_000));
    expect(envois).toBe(1);

    etats[c.id] = 'delivered';
    await svc.tourner(plus(75_000));
    l = await suivi(c.id);
    expect(l.termine).toBe(true);
    expect(l.remiseLe?.getTime()).toBe(plus(75_000).getTime());
    expect(apns.at(-1)).toEqual({ token: 'ab'.repeat(32), event: 'end', status: 'COLLECTED' });
    const act = await s.prisma.liveActivityFlaix.findFirstOrThrow({ where: { jeton: c.id } });
    expect(act.status).toBe(LiveActivityStatus.ENDED);
    expect(envois).toBe(1);
  });

  it('retente un envoi raté, puis abandonne après 3 essais', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    etats[c.id] = 'ready';
    reussite = false;
    await svc.tourner(T0);
    await svc.tourner(plus(15_000));
    expect((await suivi(c.id)).preteAnnoncee).toBe(false);
    await svc.tourner(plus(75_000));
    const l = await suivi(c.id);
    expect(l.preteAnnoncee).toBe(true);
    expect(l.essaisAnnonce).toBe(3);
  });

  it('garde la commande quand Flaix ne répond pas', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    await svc.tourner(T0);
    const l = await suivi(c.id);
    expect(l.termine).toBe(false);
    expect(l.prochaineLecture.getTime()).toBe(plus(15_000).getTime());
  });

  it('abandonne une commande passée il y a plus de 12 h', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    etats[c.id] = 'queued';
    await svc.tourner(plus(13 * 3600_000));
    expect((await suivi(c.id)).termine).toBe(true);
  });

  it('l’état en direct pour la flamme : « assigned » se lit PREPARING, et seulement pour son client', async () => {
    const svc = service();
    const c = commande();
    await svc.surveiller(userId, [c]);
    etats[c.id] = 'assigned';
    await svc.tourner(T0);

    const suivis = await svc.mesSuivis(userId, T0);
    expect(suivis).toEqual([
      expect.objectContaining({ id: c.id, numero: '1003', etat: 'assigned', status: 'PREPARING' }),
    ]);
    const autre = (
      await s.prisma.user.create({ data: { email: `${unique('autre')}@test.fr`, passwordHash: 'x', displayName: 'Autre' } })
    ).id;
    expect(await svc.mesSuivis(autre, T0)).toEqual([]);
  });

  describe('le rattrapage de la Live Activity (audit Codex du 26/11/2026)', () => {
    it('une erreur APNs passagère est reprise au tour suivant', async () => {
      const svc = service();
      const c = commande();
      await svc.surveiller(userId, [c]);
      await svc.enregistrerActivite({ userId, jeton: c.id, activityId: 'a', pushToken: 'ef'.repeat(32) });
      etats[c.id] = 'assigned';
      apnsEnPanne = true;
      await svc.tourner(T0);
      expect(apns).toHaveLength(0);
      apnsEnPanne = false;
      await svc.tourner(plus(15_000));
      expect(apns).toEqual([{ token: 'ef'.repeat(32), event: 'update', status: 'PREPARING' }]);
      // Reçu : on ne repousse plus le même état.
      await svc.tourner(plus(30_000));
      expect(apns).toHaveLength(1);
    });

    it('une activité enregistrée APRÈS le changement reçoit l’état courant', async () => {
      const svc = service();
      const c = commande();
      await svc.surveiller(userId, [c]);
      etats[c.id] = 'assigned';
      await svc.tourner(T0);
      await svc.enregistrerActivite({ userId, jeton: c.id, activityId: 'b', pushToken: 'ab'.repeat(32) });
      await svc.tourner(plus(15_000));
      expect(apns).toEqual([{ token: 'ab'.repeat(32), event: 'update', status: 'PREPARING' }]);
    });

    it('deux instances ne traitent pas la même commande : « prête » ne part qu’une fois', async () => {
      const a = service();
      const b = service();
      const c = commande();
      await a.surveiller(userId, [c]);
      etats[c.id] = 'ready';
      await Promise.all([a.tourner(T0), b.tourner(T0)]);
      expect(envois).toBe(1);
    });

    it('plus de 200 activités actives : celles en retard sont toutes rattrapées (audit Codex du 30/11/2026)', async () => {
      const svc = service();
      const n = 250;
      const jetons = Array.from({ length: n }, () => unique('jetonla').replace(/[^A-Za-z0-9_-]/g, ''));
      await s.prisma.suiviCommandeFlaix.createMany({
        data: jetons.map((jeton) => ({
          jeton,
          userId,
          numero: '2001',
          passeeLe: T0,
          etat: 'assigned',
          prochaineLecture: plus(3600_000),
        })),
      });
      // 245 déjà à jour (PREPARING reçu), 5 en retard, glissées n'importe où.
      const enRetard = new Set([3, 77, 150, 201, 249]);
      const jeton = (i: number) => `${(i + 1).toString(16).padStart(4, '0')}${'c'.repeat(60)}`;
      await s.prisma.liveActivityFlaix.createMany({
        data: jetons.map((j, i) => ({
          jeton: j,
          userId,
          activityId: `act-${i}`,
          pushToken: jeton(i),
          etatEnvoye: enRetard.has(i) ? null : 'PREPARING',
        })),
      });

      await svc.rattraperActivites(T0);
      const attendus = [...enRetard].map(jeton);
      expect(apns.filter((x) => attendus.includes(x.token)).map((x) => x.token).sort()).toEqual(attendus.sort());
      expect(apns.filter((x) => x.token.endsWith('c'.repeat(60))).length).toBe(5);

      // À jour : plus rien ne repart.
      apns = [];
      await svc.rattraperActivites(plus(15_000));
      expect(apns.filter((x) => x.token.endsWith('c'.repeat(60)))).toEqual([]);

      // La base est partagée : ces activités ne doivent pas peser sur la suite.
      await s.prisma.liveActivityFlaix.updateMany({
        where: { jeton: { in: jetons } },
        data: { status: LiveActivityStatus.ENDED },
      });
    });

    it('plus de 200 activités en échec permanent ne bloquent pas les suivantes (revue Codex du 30/11/2026)', async () => {
      const svc = service();
      const n = 206;
      const jetons = Array.from({ length: n }, () => unique('jetonpanne').replace(/[^A-Za-z0-9_-]/g, ''));
      await s.prisma.suiviCommandeFlaix.createMany({
        data: jetons.map((jeton) => ({
          jeton,
          userId,
          numero: '2002',
          passeeLe: T0,
          etat: 'assigned',
          prochaineLecture: plus(3600_000),
        })),
      });
      // Identifiants choisis pour l'ordre : les 205 premières échouent toujours,
      // la dernière marche.
      const id = (i: number) => `00000000-0000-4000-8000-${(i + 1).toString().padStart(12, '0')}`;
      const jetonPush = (i: number) => `${(i + 1).toString(16).padStart(4, '0')}${'d'.repeat(60)}`;
      await s.prisma.liveActivityFlaix.createMany({
        data: jetons.map((j, i) => ({ id: id(i), jeton: j, userId, activityId: `panne-${i}`, pushToken: jetonPush(i) })),
      });
      for (let i = 0; i < n - 1; i += 1) jetonsEnPanne.add(jetonPush(i));
      const bonne = jetonPush(n - 1);

      // Premier tour : 200 activités en échec prennent toutes les places.
      await svc.rattraperActivites(T0);
      expect(apns.some((x) => x.token === bonne)).toBe(false);
      // Tour suivant : elles sont en pause, la dernière passe.
      await svc.rattraperActivites(plus(5_000));
      expect(apns.filter((x) => x.token === bonne)).toHaveLength(1);

      await s.prisma.liveActivityFlaix.updateMany({
        where: { jeton: { in: jetons } },
        data: { status: LiveActivityStatus.ENDED },
      });
    });
  });

  describe('« Note ta commande » (26/11/2026)', () => {
    async function remise(svc: SurveillanceCommandesFlaixService) {
      const c = commande({ lieuId: 'guillaume-stadium', evenementId: '108' } as Partial<CommandeFlaix>);
      await svc.surveiller(userId, [c]);
      etats[c.id] = 'delivered';
      await svc.tourner(T0);
      return c;
    }

    it('relance 10 min après la remise, une seule fois', async () => {
      const svc = service();
      await remise(svc);
      envois = 0;
      await svc.relancerNotes(plus(9 * 60_000));
      expect(envois).toBe(0);
      await svc.relancerNotes(plus(10 * 60_000));
      expect(envois).toBe(1);
      await svc.relancerNotes(plus(20 * 60_000));
      expect(envois).toBe(1);
    });

    it('refuse une note avant la remise, l’accepte après, une seule fois, avec le lieu Flaix', async () => {
      const svc = service();
      const enCours = commande();
      await svc.surveiller(userId, [enCours]);
      await expect(svc.noter(userId, enCours.id, { stars: 5 })).rejects.toThrow(/récupérée/);

      const c = await remise(svc);
      await expect(svc.noter(userId, c.id, { stars: 4, comment: ' Top ' })).resolves.toEqual({ stars: 4 });
      const note = await s.prisma.noteCommandeFlaix.findUniqueOrThrow({ where: { jeton: c.id } });
      expect(note).toMatchObject({ stars: 4, comment: 'Top', lieuFlaix: 'guillaume-stadium', evenementFlaix: '108' });
      await expect(svc.noter(userId, c.id, { stars: 2 })).rejects.toThrow(/déjà noté/);

      const [suivi] = (await svc.mesSuivis(userId, plus(60_000))).filter((x) => x.id === c.id);
      expect(suivi).toMatchObject({ notable: false, note: 4 });
    });

    it('pas de relance pour une commande déjà notée, ni de note sur la commande d’un autre', async () => {
      const svc = service();
      const c = await remise(svc);
      await svc.noter(userId, c.id, { stars: 5 });
      envois = 0;
      await svc.relancerNotes(plus(11 * 60_000));
      expect(envois).toBe(0);

      const autre = (
        await s.prisma.user.create({ data: { email: `${unique('autre')}@test.fr`, passwordHash: 'x', displayName: 'Autre' } })
      ).id;
      await expect(svc.noter(autre, c.id, { stars: 1 })).rejects.toThrow(/introuvable/);
    });

    // AUDIT CODEX DU 30/11/2026 : le rappel était marqué avant l'envoi, et
    // perdu sur un échec. Chaque test finit sans rappel en attente : la base
    // est partagée, un rappel dû fausserait le compte des tests suivants.
    it('un envoi raté est retenté plus tard, puis part', async () => {
      const svc = service();
      const c = await remise(svc);
      reussite = false;
      await svc.relancerNotes(plus(11 * 60_000));
      let l = await suivi(c.id);
      expect(l).toMatchObject({ relanceNoteLe: null, essaisRelanceNote: 1 });
      expect(l.relanceNoteApres?.getTime()).toBe(plus(13 * 60_000).getTime());

      // Pas avant la pause.
      reussite = true;
      envois = 0;
      await svc.relancerNotes(plus(12 * 60_000));
      expect((await suivi(c.id)).relanceNoteLe).toBeNull();

      await svc.relancerNotes(plus(13 * 60_000));
      l = await suivi(c.id);
      expect(l.relanceNoteLe?.getTime()).toBe(plus(13 * 60_000).getTime());
      expect(envois).toBeGreaterThan(0);
      await svc.relancerNotes(plus(60 * 60_000));
    });

    it('abandonne après 3 essais ratés, sans relancer ensuite', async () => {
      const svc = service();
      const c = await remise(svc);
      reussite = false;
      await svc.relancerNotes(plus(11 * 60_000));
      await svc.relancerNotes(plus(13 * 60_000));
      await svc.relancerNotes(plus(23 * 60_000));
      const l = await suivi(c.id);
      expect(l.essaisRelanceNote).toBe(3);
      expect(l.relanceNoteLe?.getTime()).toBe(plus(23 * 60_000).getTime());

      reussite = true;
      await svc.relancerNotes(plus(60 * 60_000));
      expect(await suivi(c.id)).toMatchObject({ essaisRelanceNote: 3, relanceNoteLe: plus(23 * 60_000) });
      // La commande reste notable dans l'app.
      const [vue] = (await svc.mesSuivis(userId, plus(60 * 60_000))).filter((x) => x.id === c.id);
      expect(vue.notable).toBe(true);
    });
  });

  it('suivi depuis l’app : rend l’état de départ, et refuse le jeton d’un autre', async () => {
    const svc = service();
    const c = commande({ etat: 'preparing' });
    const etat = await svc.suivreDepuisLApp(userId, c.id, [c]);
    expect(etat).toMatchObject({ status: 'PREPARING', orderNumber: '1003', pickupPoint: 'Burger king' });

    const autre = (
      await s.prisma.user.create({ data: { email: `${unique('autre')}@test.fr`, passwordHash: 'x', displayName: 'Autre' } })
    ).id;
    await expect(svc.suivreDepuisLApp(autre, c.id, [])).rejects.toThrow(/introuvable/);
    await expect(
      svc.enregistrerActivite({ userId: autre, jeton: c.id, activityId: 'x', pushToken: 'cd'.repeat(32) }),
    ).rejects.toThrow(/introuvable/);
  });

  it('les ventes Flaix REMISES entrent dans le CA du back-office, HT taux par taux, annulées exclues (Rémi, 08/12 et 14/12)', async () => {
    const svc = service();
    // Les commandes Flaix comptent à partir du 01/12/2026, ou de la date posée
    // sur Railway (Rémi, 14/12 : « une seule date ») ; ici, une heure avant T0.
    process.env.VENTES_FLAIX_DEPUIS = new Date(T0.getTime() - 3_600_000).toISOString();
    const avant = await s.backoffice.getGlobalKpis();
    // Frites à 10 % (10 €) + bière à 20 % (6 €) : 16 € TTC, 14,09 € HT.
    const detaillee = commande({ totalTtc: 16, lignes: [
      { produit: 'Frites', quantite: 2, totalTtc: 10, tauxTva: 10 },
      { produit: 'Bière', quantite: 1, totalTtc: 6, tauxTva: 20 },
    ] });
    // Sans taux de TVA : son TTC compte, son HT manque.
    const sansTaux = commande({ totalTtc: 5 });
    const annulee = commande({ totalTtc: 40 });
    // Jamais remise : ne compte pas (Rémi, 14/12 : remises seulement).
    const jamaisRemise = commande({ totalTtc: 25 });
    await svc.surveiller(userId, [detaillee, sansTaux, annulee, jamaisRemise]);
    await s.prisma.suiviCommandeFlaix.update({ where: { jeton: annulee.id }, data: { etat: 'cancelled' } });
    await s.prisma.suiviCommandeFlaix.updateMany({
      where: { jeton: { in: [detaillee.id, sansTaux.id, annulee.id] } },
      data: { remiseLe: plus(1_800_000) },
    });

    expect((await suivi(detaillee.id)).totalHtCentimes).toBe(909 + 500);
    expect((await suivi(sansTaux.id)).totalHtCentimes).toBeNull();

    const apres = await s.backoffice.getGlobalKpis();
    expect(apres.revenue.caTtcCents - avant.revenue.caTtcCents).toBe(1600 + 500);
    expect(apres.revenue.caHtCents - avant.revenue.caHtCents).toBe(1409);
    expect(apres.ordersCount - avant.ordersCount).toBe(2);
    expect(apres.flaix.commandes - avant.flaix.commandes).toBe(2);
    expect(apres.flaix.commandesSansHt - avant.flaix.commandesSansHt).toBe(1);

    // La liste relue apporte enfin les taux : le HT se complète, sans rien écraser.
    await svc.surveiller(userId, [{ ...sansTaux, lignes: [{ produit: 'Eau', quantite: 1, totalTtc: 5, tauxTva: 5.5 }] }]);
    const complete = await suivi(sansTaux.id);
    expect(complete.totalHtCentimes).toBe(474);
    expect(complete.totalTtcCentimes).toBe(500);

    // Une commande passée AVANT la date d'arrêt est dans le chiffre officiel : pas de doublon.
    process.env.VENTES_FLAIX_DEPUIS = new Date(T0.getTime() + 3_600_000).toISOString();
    const plusTard = await s.backoffice.getGlobalKpis();
    expect(apres.flaix.commandes - plusTard.flaix.commandes).toBeGreaterThanOrEqual(2);
    delete process.env.VENTES_FLAIX_DEPUIS;
  });
});
