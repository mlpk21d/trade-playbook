import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strategies, scenarios, checklist } from '../shared/catalog.js';
import { filterStrategies } from '../shared/search.js';
import { pool, listStrategies } from './database.js';

export const app = express();
app.disable('x-powered-by');
app.get('/api/health', async (_req, res) => {
  try {
    if (pool) await pool.query('SELECT 1');
    res.json({ok:true, storage:pool ? 'postgresql' : 'bundled-catalog'});
  } catch { res.status(503).json({ok:false}); }
});
app.get('/api/strategies', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.slice(0,200) : '';
  const category = typeof req.query.category === 'string' ? req.query.category.slice(0,50) : '';
  try { res.json(pool ? await listStrategies(query,category) : filterStrategies(strategies,query,category)); }
  catch (error) { console.error('Catalog query failed',error.message); res.status(503).json({error:'Strategy catalog unavailable.'}); }
});
app.get('/api/scenarios', (_req,res) => res.json(scenarios));
app.get('/api/checklist', (_req,res) => res.json(checklist));
app.use('/api', (_req,res) => res.status(404).json({error:'Not found'}));
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
app.use(express.static(dist));
app.get(/.*/, (_req,res) => res.sendFile(path.join(dist,'index.html')));
