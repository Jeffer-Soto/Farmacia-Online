import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name}.`);
  return value;
}

const options: DataSourceOptions = {
  type: 'mssql',
  host: requiredEnvironmentVariable('DB_HOST'),
  port: Number(requiredEnvironmentVariable('DB_PORT')),
  username: requiredEnvironmentVariable('DB_USERNAME'),
  password: requiredEnvironmentVariable('DB_PASSWORD'),
  database: requiredEnvironmentVariable('DB_NAME'),
  schema: 'dbo',
  entities: [__dirname + '/entities/*{.js,.ts}'],
  migrations: [__dirname + '/migrations/*{.js,.ts}'],
  migrationsTableName: 'typeorm_migrations',
  synchronize: false,
  options: {
    encrypt: process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
  },
  pool: { min: 0, max: 10 },
  connectionTimeout: 30_000,
  requestTimeout: 30_000,
};

export default new DataSource(options);
