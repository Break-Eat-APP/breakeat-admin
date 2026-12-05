import { Controller, Get, HttpCode, Post, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ROUTES_HORS_PREFIXE } from './routes-hors-prefixe';

/**
 * LES WEBHOOKS RESTENT À LA RACINE (05/12/2026) : la nouvelle écriture du joker
 * (`webhooks/*path`) doit laisser `/webhooks/stripe` et `/webhooks/flaix` hors
 * de `/api/v1` — l'adresse déclarée chez Stripe et chez Flaix — et y garder
 * tout le reste. Une vraie application Nest, sur un port libre.
 */
@Controller('webhooks/stripe')
class StripeFactice {
  @Post()
  @HttpCode(200)
  recu() {
    return { ok: 'stripe' };
  }
}

@Controller('webhooks/flaix')
class FlaixFactice {
  @Post()
  @HttpCode(200)
  recu() {
    return { ok: 'flaix' };
  }
}

@Controller('health')
class SanteFactice {
  @Get()
  sante() {
    return { ok: 'health' };
  }
}

@Controller('public/venues')
class LieuxFactices {
  @Get()
  lieux() {
    return { ok: 'venues' };
  }
}

describe('ROUTES_HORS_PREFIXE', () => {
  let app: INestApplication;
  let base: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [StripeFactice, FlaixFactice, SanteFactice, LieuxFactices],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.setGlobalPrefix('api/v1', { exclude: ROUTES_HORS_PREFIXE });
    await app.listen(0, '127.0.0.1');
    base = (await app.getUrl()).replace('[::1]', '127.0.0.1');
  });

  afterAll(async () => {
    await app.close();
  });

  it('n’emploie plus de joker anonyme', () => {
    expect(ROUTES_HORS_PREFIXE.some((r) => r.includes('(.*)'))).toBe(false);
  });

  it('/webhooks/stripe et /webhooks/flaix restent à la racine', async () => {
    expect((await fetch(`${base}/webhooks/stripe`, { method: 'POST' })).status).toBe(200);
    expect((await fetch(`${base}/webhooks/flaix`, { method: 'POST' })).status).toBe(200);
    expect((await fetch(`${base}/api/v1/webhooks/stripe`, { method: 'POST' })).status).toBe(404);
  });

  it('/health reste à la racine', async () => {
    expect((await fetch(`${base}/health`)).status).toBe(200);
  });

  it('le reste est sous /api/v1', async () => {
    expect((await fetch(`${base}/api/v1/public/venues`)).status).toBe(200);
    expect((await fetch(`${base}/public/venues`)).status).toBe(404);
  });
});
