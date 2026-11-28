import { Connection } from 'typeorm/browser';
import { Asset } from 'expo-asset';

import { BundledDatabaseMetadata } from './bundledDatabase';
import Database from './Database';

// Web preview only (see web/README.md): the bundled arkham4.db is opened by
// web/preload.js as a separate sql.js database, and copied in here instead of
// via ATTACH DATABASE, which needs a real filesystem.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const sqlState: { copyBundledTables: (tables: string[]) => number } = require('../../../web/sqlState');

const TABLES = ['card', 'rule', 'taboo_set', 'faq_entry', 'encounter_set', 'investigator_set'];

export async function loadBundledDatabaseIfNeeded(
  connection: Connection
): Promise<BundledDatabaseMetadata | null> {
  try {
    const result: { count?: number }[] = await connection.query('SELECT COUNT(*) as count FROM card');
    if (result[0]?.count) {
      return null;
    }
    const metadataAsset = Asset.fromModule(require('../../../assets/generated/arkham4.metadata.txt'));
    const response = await fetch(metadataAsset.uri);
    const metadata: BundledDatabaseMetadata = await response.json();
    if (metadata.schemaVersion !== Database.SCHEMA_VERSION) {
      console.log(`Bundled database schema ${metadata.schemaVersion} != ${Database.SCHEMA_VERSION}, skipping`);
      return null;
    }
    const copied = sqlState.copyBundledTables(TABLES);
    return copied > 0 ? metadata : null;
  } catch (e) {
    console.warn('Error loading bundled database on web', e);
    return null;
  }
}
