import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

const androidOrigin = 'https://localhost';
const defaultOrigins = [
  'http://localhost:3000',
  'http://localhost:4200',
  'http://localhost',
  'http://localhost:8100',
];

export function getCorsOptions(configuredOrigins?: string): CorsOptions {
  const origins = configuredOrigins
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin: [
      ...new Set([androidOrigin, ...(origins?.length ? origins : defaultOrigins)]),
    ],
    credentials: true,
  };
}
