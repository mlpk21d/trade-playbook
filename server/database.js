import pg from 'pg';
export const pool = process.env.DATABASE_URL ? new pg.Pool({connectionString:process.env.DATABASE_URL}) : null;
export async function listStrategies(query, category) {
  const values = [];
  const clauses = [];
  if (category) { values.push(category); clauses.push(`category = $${values.length}`); }
  for (const token of query.trim().toLowerCase().split(/\s+/).filter(Boolean)) {
    values.push('%' + token.replace(/[\\%_]/g, '\\$&') + '%');
    clauses.push(`search_text LIKE $${values.length}`);
  }
  const {rows} = await pool.query(`SELECT id,title,category,timeframe,summary,setup,trigger,invalidation,target,source,section,caveat FROM strategies ${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''} ORDER BY sort_order`, values);
  return rows;
}
