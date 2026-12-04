import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { OptionalJwtAuthGuard, presenteUnJeton } from './optional-jwt-auth.guard';

/**
 * Incident du 03/12/2026 au Dôme : un jeton EXPIRÉ passait en anonyme, et le
 * lien Flaix partait sans l'e-mail du client.
 */
function contexte(authorization?: string | string[]): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers: authorization === undefined ? {} : { authorization } }) }),
  } as unknown as ExecutionContext;
}

describe('OptionalJwtAuthGuard', () => {
  const garde = new OptionalJwtAuthGuard();

  it('un jeton valide : le client est reconnu', () => {
    const client = { sub: 'u1' };
    expect(garde.handleRequest(null, client, undefined, contexte('Bearer bon'))).toBe(client);
  });

  it('aucun jeton : visiteur anonyme, la requête passe', () => {
    expect(garde.handleRequest(null, false, undefined, contexte())).toBeUndefined();
    expect(garde.handleRequest(null, false, undefined, contexte(''))).toBeUndefined();
    expect(garde.handleRequest(null, false, undefined, contexte('Bearer '))).toBeUndefined();
  });

  it('un jeton présent mais expiré ou faux : 401, pour que l’app renouvelle sa session', () => {
    expect(() => garde.handleRequest(null, false, { name: 'TokenExpiredError' }, contexte('Bearer expire'))).toThrow(
      UnauthorizedException,
    );
    expect(() => garde.handleRequest(null, false, undefined, contexte(['Bearer faux']))).toThrow(UnauthorizedException);
  });

  it('reconnaît un en-tête Bearer, quelle que soit la casse', () => {
    expect(presenteUnJeton(contexte('bearer abc'))).toBe(true);
    expect(presenteUnJeton(contexte('Basic abc'))).toBe(false);
  });
});
