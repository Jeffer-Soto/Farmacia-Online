import { validateEnvironment } from './validate-environment';

const validEnvironment = () => ({
  DB_HOST: 'localhost',
  DB_PORT: '1433',
  DB_USERNAME: 'sa',
  DB_PASSWORD: 'a-local-development-password',
  DB_NAME: 'farmacia_online',
  CORS_ORIGINS: 'http://localhost:4200,https://farmatica.example.com',
  JWT_ACCESS_SECRET: 'access-secret-with-more-than-32-bytes-0001',
  JWT_REFRESH_SECRET: 'refresh-secret-with-more-than-32-bytes-0002',
});

describe('validateEnvironment', () => {
  it('accepts explicit HTTP origins and independent JWT secrets', () => {
    expect(validateEnvironment(validEnvironment()).DB_NAME).toBe('farmacia_online');
  });

  it('rejects wildcard CORS origins', () => {
    expect(() => validateEnvironment({ ...validEnvironment(), CORS_ORIGINS: '*' }))
      .toThrow('CORS_ORIGINS debe contener orígenes explícitos');
  });

  it('rejects CORS entries that include a path', () => {
    expect(() => validateEnvironment({ ...validEnvironment(), CORS_ORIGINS: 'https://farmatica.example.com/admin' }))
      .toThrow('debe contener orígenes HTTP/HTTPS sin rutas');
  });

  it('rejects identical JWT secrets', () => {
    const environment = validEnvironment();
    environment.JWT_REFRESH_SECRET = environment.JWT_ACCESS_SECRET;
    expect(() => validateEnvironment(environment)).toThrow('Configure secretos JWT distintos');
  });

  it('rejects an invalid SQL Server port', () => {
    expect(() => validateEnvironment({ ...validEnvironment(), DB_PORT: '70000' }))
      .toThrow('DB_PORT debe ser un puerto válido.');
  });
});
