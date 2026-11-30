import { ForbiddenException, HttpException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { DEPOTS_PAR_FENETRE, FENETRE_DEPOTS_MS, GestionnaireDuClubGuard } from './gestionnaire-du-club.guard';

const ORG = '11111111-1111-4111-8111-111111111111';

function prisma(role: 'ORG_ADMIN' | 'STAFF' | null, global = 'CUSTOMER') {
  return {
    user: { findUnique: jest.fn().mockResolvedValue({ globalRole: global }) },
    organizationMember: { findUnique: jest.fn().mockResolvedValue(role ? { orgRole: role } : null) },
  } as never;
}
function contexte(orgId: string, sub: string | null = 'u1'): ExecutionContext {
  const req = { params: { orgId }, user: sub ? { sub } : undefined };
  return { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext;
}

describe('les droits AVANT le fichier (audit Codex du 01/12/2026)', () => {
  it('un gestionnaire du club passe ; le super admin aussi', async () => {
    await expect(new GestionnaireDuClubGuard(prisma('ORG_ADMIN')).canActivate(contexte(ORG))).resolves.toBe(true);
    await expect(new GestionnaireDuClubGuard(prisma(null, 'SUPER_ADMIN')).canActivate(contexte(ORG))).resolves.toBe(true);
  });

  it('un membre sans rôle de gestion, ou un étranger au club, est refusé', async () => {
    await expect(new GestionnaireDuClubGuard(prisma('STAFF')).canActivate(contexte(ORG))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(new GestionnaireDuClubGuard(prisma(null)).canActivate(contexte(ORG))).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('sans compte, ou un club mal écrit : refusé sans même interroger la base', async () => {
    const p = prisma('ORG_ADMIN');
    await expect(new GestionnaireDuClubGuard(p).canActivate(contexte(ORG, null))).resolves.toBe(false);
    await expect(new GestionnaireDuClubGuard(p).canActivate(contexte('pas-un-club'))).resolves.toBe(false);
    expect((p as { user: { findUnique: jest.Mock } }).user.findUnique).not.toHaveBeenCalled();
  });

  it(`${DEPOTS_PAR_FENETRE} dépôts par fenêtre et par compte, puis 429, puis de nouveau après la fenêtre`, () => {
    const g = new GestionnaireDuClubGuard(prisma('ORG_ADMIN'));
    for (let i = 0; i < DEPOTS_PAR_FENETRE; i += 1) g.compter('u1', 1_000 + i);
    expect(() => g.compter('u1', 2_000)).toThrow(HttpException);
    // Un autre compte n'est pas gêné.
    expect(() => g.compter('u2', 2_000)).not.toThrow();
    expect(() => g.compter('u1', 1_000 + FENETRE_DEPOTS_MS + 100)).not.toThrow();
  });
});
