import { Controller, HttpCode, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getCorsOptions } from './cors.config';

jest.setTimeout(30000);

@Controller('api/auth')
class CorsTestController {
  @Post('login')
  @HttpCode(200)
  login() {
    return { ok: true };
  }
}

describe('CORS configuration', () => {
  let app: INestApplication | undefined;

  async function startApp(configuredOrigins?: string) {
    const module = await Test.createTestingModule({
      controllers: [CorsTestController],
    }).compile();
    app = module.createNestApplication();
    app.enableCors(getCorsOptions(configuredOrigins));
    await app.listen(0, '127.0.0.1');
    return `${await app.getUrl()}/api/auth/login`;
  }

  function preflight(url: string, origin: string) {
    return fetch(url, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });
  }

  afterEach(async () => {
    if (app) {
      await app.close();
      app = undefined;
    }
  });

  it.each([
    'https://localhost',
    'http://localhost',
    'http://localhost:8100',
    'http://localhost:3000',
    'http://localhost:4200',
  ])('allows the default origin %s', async (origin) => {
    const response = await preflight(await startApp(), origin);

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    expect(response.headers.get('Access-Control-Allow-Credentials')).toBe('true');
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('content-type');
  });

  it('keeps Android HTTPS localhost alongside configured origins and trims entries', async () => {
    const url = await startApp(
      ' https://frontend.example, , http://localhost:8100, https://localhost '
    );

    for (const origin of [
      'https://frontend.example',
      'http://localhost:8100',
      'https://localhost',
    ]) {
      const response = await preflight(url, origin);

      expect(response.status).toBe(204);
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    }

    const response = await preflight(url, 'http://localhost:4200');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(getCorsOptions('https://localhost,https://localhost').origin).toEqual([
      'https://localhost',
    ]);
  });

  it.each(['https://untrusted.example', 'https://localhost:8100', 'http://localhost:1234'])(
    'does not allow origin %s',
    async (origin) => {
      const response = await preflight(await startApp(), origin);

      expect(response.status).toBe(204);
      expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
    }
  );

  it('includes CORS headers on an allowed POST response, but not an untrusted one', async () => {
    const url = await startApp('https://frontend.example');

    for (const [origin, expected] of [
      ['https://localhost', 'https://localhost'],
      ['https://frontend.example', 'https://frontend.example'],
      ['https://untrusted.example', null],
    ] as const) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: '{}',
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(expected);
    }
  });

  it('uses defaults when the configured value contains no origins', async () => {
    const url = await startApp(' , ');
    const response = await preflight(url, 'http://localhost:4200');

    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:4200');
  });
});
