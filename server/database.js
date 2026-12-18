import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strategies } from '../shared/catalog.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const schema = readFileSync(new URL('../db/001_catalog.sql', import.meta.url), 'utf8');

export function databasePath() {
  const configured = process.env.SQLITE_PATH || 'data/trade-playbook.sqlite';
  return configured === ':memory:' ? configured : resolve(root, configured);
}

export function openDatabase(filename = databasePath()) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    if (filename !== ':memory:') db.exec('PRAGMA journal_mode=WAL;');
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function migrateDatabase(db) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    db.exec(schema);
    const upsert = db.prepare(`INSERT INTO strategies
      (id,sort_order,title,category,timeframe,summary,setup,trigger,invalidation,target,source,section,caveat)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT (id) DO UPDATE SET sort_order=excluded.sort_order,title=excluded.title,
        category=excluded.category,timeframe=excluded.timeframe,summary=excluded.summary,
        setup=excluded.setup,trigger=excluded.trigger,invalidation=excluded.invalidation,
        target=excluded.target,source=excluded.source,section=excluded.section,caveat=excluded.caveat`);
    for (const [index,s] of strategies.entries()) {
      upsert.run(s.id,index,s.title,s.category,s.timeframe,s.summary,s.setup,s.trigger,s.invalidation,s.target,s.source,s.section,s.caveat);
    }
    // Rebuild once per explicit migration/startup to ensure complete coverage.
    db.exec("INSERT INTO strategies_search(strategies_search) VALUES('rebuild');");
    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}

export function listStrategies(db, query = '', category = '') {
  const clauses = [];
  const values = [];
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (category) { clauses.push('category = ?'); values.push(category); }
  const indexed = tokens.filter(token => [...token].length >= 3 && !token.includes('\0'));
  if (indexed.length) {
    // Quote each literal token so FTS operators and punctuation cannot change the query.
    const expression = indexed.map(token => '"' + token.replaceAll('"','""') + '"').join(' AND ');
    clauses.push('rowid IN (SELECT rowid FROM strategies_search WHERE strategies_search MATCH ?)');
    values.push(expression);
  }
  // FTS5 trigram cannot index terms shorter than three characters.
  // Exact substring checks also preserve the original search semantics.
  for (const token of tokens) { clauses.push('instr(search_text, ?) > 0'); values.push(token); }
  return db.prepare(`SELECT id,title,category,timeframe,summary,setup,trigger,invalidation,target,source,section,caveat
    FROM strategies ${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''} ORDER BY sort_order`).all(...values);
}
