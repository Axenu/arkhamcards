// Holds the in-memory sql.js databases used by the web preview build:
// `main` is what the app's typeorm connection talks to, `bundled` is the
// read-only arkham4.db that ships with the app.
let main = null;
let bundled = null;

function copyTable(table) {
  const columns = main.exec(`PRAGMA table_info("${table}")`)[0];
  if (!columns) return 0;
  const mainColumns = new Set(columns.values.map(row => row[1]));
  const result = bundled.exec(`SELECT * FROM "${table}"`)[0];
  if (!result) return 0;
  const usable = result.columns
    .map((name, index) => ({ name, index }))
    .filter(col => mainColumns.has(col.name));
  const sql = `INSERT OR IGNORE INTO "${table}" (${usable.map(c => `"${c.name}"`).join(', ')}) VALUES (${usable.map(() => '?').join(', ')})`;
  const stmt = main.prepare(sql);
  try {
    result.values.forEach(row => {
      stmt.run(usable.map(c => row[c.index]));
    });
  } finally {
    stmt.free();
  }
  return result.values.length;
}

module.exports = {
  setDatabases(mainDb, bundledDb) {
    main = mainDb;
    bundled = bundledDb;
  },
  getDatabase() {
    if (!main) {
      throw new Error('Web SQLite database was not preloaded');
    }
    return main;
  },
  /** Copies the bundled card tables into the main database. Returns rows copied. */
  copyBundledTables(tables) {
    if (!main || !bundled) return 0;
    let total = 0;
    main.exec('PRAGMA foreign_keys = OFF');
    main.exec('BEGIN TRANSACTION');
    try {
      tables.forEach(table => {
        total += copyTable(table);
      });
      main.exec('COMMIT');
    } catch (e) {
      main.exec('ROLLBACK');
      throw e;
    } finally {
      main.exec('PRAGMA foreign_keys = ON');
    }
    return total;
  },
};
