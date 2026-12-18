import { readFile } from 'node:fs/promises';
import { pool } from '../server/database.js';
import { strategies } from '../shared/catalog.js';
if (!pool) throw new Error('Set DATABASE_URL before running the migration.');
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query(await readFile(new URL('../db/001_catalog.sql', import.meta.url), 'utf8'));
  for (const [index, s] of strategies.entries()) {
    await client.query(`INSERT INTO strategies (id,sort_order,title,category,timeframe,summary,setup,trigger,invalidation,target,source,section,caveat)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (id) DO UPDATE SET sort_order=EXCLUDED.sort_order,title=EXCLUDED.title,category=EXCLUDED.category,timeframe=EXCLUDED.timeframe,summary=EXCLUDED.summary,setup=EXCLUDED.setup,trigger=EXCLUDED.trigger,invalidation=EXCLUDED.invalidation,target=EXCLUDED.target,source=EXCLUDED.source,section=EXCLUDED.section,caveat=EXCLUDED.caveat`,
      [s.id,index,s.title,s.category,s.timeframe,s.summary,s.setup,s.trigger,s.invalidation,s.target,s.source,s.section,s.caveat]);
  }
  await client.query('COMMIT');
  console.log(`Indexed ${strategies.length} strategies.`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally { client.release(); await pool.end(); }
