// Web preview replacement for @op-engineering/op-sqlite backed by sql.js.
// The database bytes are preloaded by web/preload.js before the app starts,
// so `open()` can stay synchronous like the native API.
const state = require('../sqlState');

function rowsFromStatement(stmt) {
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  return rows;
}

function normalizeParams(params) {
  if (!params) return [];
  return params.map(p => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p;
  });
}

function execute(db, sql, params) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(normalizeParams(params));
    const rows = rowsFromStatement(stmt);
    const rowsAffected = db.getRowsModified();
    let insertId;
    if (/^\s*INSERT/i.test(sql)) {
      const res = db.exec('SELECT last_insert_rowid() AS id');
      insertId = res[0] && res[0].values[0][0];
    }
    return { rows, rowsAffected, insertId };
  } finally {
    stmt.free();
  }
}

function open() {
  const db = state.getDatabase();
  const api = {
    execute: async(sql, params) => execute(db, sql, params),
    executeSync: (sql, params) => execute(db, sql, params),
    executeWithHostObjects: async(sql, params) => execute(db, sql, params),
    transaction: async(fn) => {
      db.exec('BEGIN TRANSACTION');
      try {
        await fn({
          execute: async(sql, params) => execute(db, sql, params),
          commit: async() => undefined,
          rollback: async() => undefined,
        });
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    close: () => undefined,
    attach: () => undefined,
    detach: () => undefined,
  };
  return api;
}

module.exports = { open };
