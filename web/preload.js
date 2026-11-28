// Web preview entry: loads sql.js and the bundled card database, then boots the app.
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import initSqlJs from 'sql.js/dist/sql-asm.js';
import sqlState from './sqlState';

async function boot() {
  const SQL = await initSqlJs();
  let bundled = null;
  try {
    const asset = Asset.fromModule(require('../assets/generated/arkham4.db'));
    const response = await fetch(asset.uri);
    const buffer = await response.arrayBuffer();
    console.log(`[web preview] loaded card database ${asset.uri} (${buffer.byteLength} bytes)`);
    bundled = new SQL.Database(new Uint8Array(buffer));
  } catch (e) {
    console.warn('Could not load bundled card database, starting empty', e);
  }
  try {
    await Font.loadAsync(require('./fonts'));
  } catch (e) {
    console.warn('Could not load fonts', e);
  }
  sqlState.setDatabases(new SQL.Database(), bundled);
  require('../index.js');
}

boot();
