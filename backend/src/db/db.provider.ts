import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

export const DRIZZLE = Symbol('drizzle');

export type Database = NodePgDatabase<typeof schema>;

export const DbProvider: Provider = {
  provide: DRIZZLE,
  useFactory: (config: ConfigService): Database => {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    const pool = new Pool({ connectionString });
    return drizzle(pool, { schema });
  },
  inject: [ConfigService],
};
