import { StudioDatabase } from '../src/host/db/studio-db';
import type { StudioData } from '../src/shared/types';

/** Read the terminal SQLite snapshot through the production database mapping. */
export function readStudioDb(rootDir: string): StudioData {
  const database = new StudioDatabase(rootDir);
  try {
    return database.read();
  } finally {
    database.close();
  }
}

/** Replace the terminal SQLite snapshot and close the handle before returning. */
export function writeStudioDb(rootDir: string, data: StudioData): void {
  const database = new StudioDatabase(rootDir);
  try {
    database.write(data);
  } finally {
    database.close();
  }
}

/** Open the terminal SQLite database, apply raw SQL mutations and always close it. */
export function mutateStudioDb(rootDir: string, mutate: (database: StudioDatabase) => void): void {
  const database = new StudioDatabase(rootDir);
  try {
    mutate(database);
  } finally {
    database.close();
  }
}
