export function validateEnvironment(
  values: Record<string, unknown>,
): Record<string, unknown> {
  const required = [
    'DB_HOST',
    'DB_PORT',
    'DB_USERNAME',
    'DB_PASSWORD',
    'DB_NAME',
    'CORS_ORIGINS',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
  ];

  for (const name of required) {
    if (typeof values[name] !== 'string' || values[name].length === 0) {
      throw new Error(`Falta la variable de entorno ${name}.`);
    }
  }

  const port = Number(values.DB_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('DB_PORT debe ser un puerto válido.');
  }

  const accessSecret = values.JWT_ACCESS_SECRET;
  const refreshSecret = values.JWT_REFRESH_SECRET;
  if (
    typeof accessSecret !== 'string' ||
    typeof refreshSecret !== 'string' ||
    Buffer.byteLength(accessSecret, 'utf8') < 32 ||
    Buffer.byteLength(refreshSecret, 'utf8') < 32 ||
    accessSecret.startsWith('replace-') ||
    refreshSecret.startsWith('replace-') ||
    accessSecret === refreshSecret
  ) {
    throw new Error(
      'Configure secretos JWT distintos y aleatorios de al menos 32 bytes.',
    );
  }

  const corsOrigins = (values.CORS_ORIGINS as string)
    .split(',')
    .map((origin) => origin.trim());
  if (corsOrigins.some((origin) => !origin || origin === '*')) {
    throw new Error('CORS_ORIGINS debe contener orígenes explícitos; no use * ni valores vacíos.');
  }
  for (const origin of corsOrigins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`CORS_ORIGINS contiene un origen inválido: ${origin}.`);
    }
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.origin !== origin ||
      parsed.username.length > 0 ||
      parsed.password.length > 0
    ) {
      throw new Error(`CORS_ORIGINS debe contener orígenes HTTP/HTTPS sin rutas: ${origin}.`);
    }
  }

  return values;
}
