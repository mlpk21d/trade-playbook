import test from 'node:test';
import assert from 'node:assert/strict';
import {strategies, scenarios, checklist} from '../shared/catalog.js';
import {filterStrategies} from '../shared/search.js';
import {app} from '../server/app.js';
test('catalog IDs and scenario strategy references are indexed and valid',()=>{
  const ids=new Set(strategies.map(s=>s.id));
  assert.equal(ids.size,strategies.length);
  assert.equal(new Set(scenarios.map(s=>s.id)).size,scenarios.length);
  for(const s of scenarios) for(const id of s.strategies) assert.ok(ids.has(id),id);
  for(const s of strategies) for(const field of ['title','summary','category','timeframe','setup','trigger','invalidation','target','section','source']) assert.ok(s[field],s.id+': '+field);
  assert.equal(new Set(checklist.map(c=>c.id)).size,checklist.length);
});
test('case-insensitive multi-word and category filters',()=>{
  assert.ok(filterStrategies(strategies,'VWAP momentum').some(s=>s.id==='vwap'));
  assert.ok(filterStrategies(strategies,'', 'Reversal').every(s=>s.category==='Reversal'));
  assert.deepEqual(filterStrategies(strategies,'no possible matches'),[]);
});
test('API serves status, catalog, search, scenarios, checklist and 404',async()=>{
  const server=app.listen(0,'127.0.0.1');
  try{
    // listen may resolve asynchronously
    if(!server.address()) await new Promise(resolve=>server.once('listening',resolve));
    const url='http://127.0.0.1:'+server.address().port;
    const health=await fetch(url+'/api/health').then(r=>r.json());
    assert.equal(health.ok,true);
    assert.equal((await fetch(url+'/api/strategies').then(r=>r.json())).length,strategies.length);
    const result=await fetch(url+'/api/strategies?q=VWAP&category=Continuation').then(r=>r.json());
    assert.ok(result.some(s=>s.id==='vwap'));
    assert.equal((await fetch(url+'/api/scenarios').then(r=>r.json())).length,scenarios.length);
    assert.equal((await fetch(url+'/api/checklist').then(r=>r.json())).length,checklist.length);
    assert.equal((await fetch(url+'/api/missing')).status,404);
  } finally { await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve())); }
});
