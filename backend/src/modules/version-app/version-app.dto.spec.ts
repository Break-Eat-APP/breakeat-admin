import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ReglerVersionsDto } from './version-app.controller';

/** Le pipe RÉEL (options de main.ts) : les champs libres doivent survivre au whitelisting. */
describe('ReglerVersionsDto (pipe de validation réel)', () => {
  const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
  const meta = { type: 'body' as const, metatype: ReglerVersionsDto };

  it('laisse passer ios, android et message', async () => {
    const corps = { ios: { minimale: '1.1.4', conseillee: '1.1.6' }, android: { minimale: null }, message: 'Salut' };
    await expect(pipe.transform(corps, meta)).resolves.toMatchObject(corps);
  });

  it('refuse un champ inconnu', async () => {
    await expect(pipe.transform({ ios: {}, pirate: 1 }, meta)).rejects.toBeInstanceOf(BadRequestException);
  });
});
