import fs from "fs";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { INIT_SCHEMA_SQL } from "./bootstrap";

export type SeikoDb =
  | PgliteDatabase<typeof schema>
  | PostgresJsDatabase<typeof schema>;

type GlobalDbState = {
  dbPromise?: Promise<SeikoDb>;
  pgliteClient?: PGlite;
};

const globalForDb = globalThis as unknown as GlobalDbState;

async function createDbInstance(): Promise<SeikoDb> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const client = postgres(databaseUrl, {
      max: 10,
      prepare: false,
    });
    const db = drizzlePostgres(client, { schema });
    return db;
  }

  const dataDir =
    process.env.PGLITE_DATA_DIR ||
    path.join(process.cwd(), ".data", "pglite");

  if (dataDir !== "memory://") {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const pglite =
    dataDir === "memory://" ? new PGlite() : new PGlite(dataDir);
  await pglite.exec(INIT_SCHEMA_SQL);
  globalForDb.pgliteClient = pglite;
  return drizzlePglite(pglite, { schema });
}

export async function getDb(): Promise<SeikoDb> {
  if (!globalForDb.dbPromise) {
    globalForDb.dbPromise = createDbInstance();
  }
  return globalForDb.dbPromise;
}

export async function createInMemoryTestDb(): Promise<{
  db: PgliteDatabase<typeof schema>;
  close: () => Promise<void>;
}> {
  const client = new PGlite();
  await client.exec(INIT_SCHEMA_SQL);
  const db = drizzlePglite(client, { schema });
  return {
    db,
    close: async () => {
      await client.close();
    },
  };
}
