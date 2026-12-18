import test from 'node:test';
import assert from 'node:assert/strict';
import {strategies, scenarios, checklist} from '../shared/catalog.js';
import {filterStrategies} from '../shared/search.js';
import {createApp} from '../server/app.js';
import {openDatabase, migrateDatabase, listStrategies} from '../server/database.js';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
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
  const db=openDatabase(':memory:');
  migrateDatabase(db);
  const server=createApp(db).listen(0,'127.0.0.1');
  try{
    // listen may resolve asynchronously
    if(!server.address()) await new Promise(resolve=>server.once('listening',resolve));
    const url='http://127.0.0.1:'+server.address().port;
    const health=await fetch(url+'/api/health').then(r=>r.json());
    assert.deepEqual(health,{ok:true,storage:"sqlite"});
    assert.equal((await fetch(url+'/api/strategies').then(r=>r.json())).length,strategies.length);
    const result=await fetch(url+'/api/strategies?q=VWAP&category=Continuation').then(r=>r.json());
    assert.ok(result.some(s=>s.id==='vwap'));
    assert.equal((await fetch(url+'/api/scenarios').then(r=>r.json())).length,scenarios.length);
    assert.equal((await fetch(url+'/api/checklist').then(r=>r.json())).length,checklist.length);
    assert.equal((await fetch(url+'/api/missing')).status,404);
  } finally { await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve())); db.close(); }
});

test('SQLite migration is repeatable and the on-disk content persists',()=>{
  const directory=mkdtempSync(join(tmpdir(),'trade-playbook-test-'));
  const filename=join(directory,'catalog.sqlite');
  try {
    let db=openDatabase(filename);
    try {
      migrateDatabase(db);
      migrateDatabase(db);
      assert.equal(listStrategies(db).length,strategies.length);
    } finally { db.close(); }
    db=openDatabase(filename);
    try {
      assert.equal(listStrategies(db).length,strategies.length);
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
      const indexes=db.prepare("SELECT name FROM sqlite_master WHERE type IN ('index','table')").all().map(r=>r.name);
      assert.ok(indexes.includes('strategies_search'));
      assert.ok(indexes.includes('strategies_category_order_idx'));
      assert.ok(indexes.includes('strategies_order_idx'));
    } finally { db.close(); }
  } finally { rmSync(directory,{recursive:true,force:true}); }
});
test('SQLite indexed search matches literal catalog search including punctuation and short terms',()=>{
  const db=openDatabase(':memory:');
  try {
    migrateDatabase(db);
    for(const query of ['VWAP momentum','5m','15-5-1','PDH','EMA + VWAP','"','%','_','OR','no possible matches','AND','-','"ab','a"b','\\x']){
      const expected=filterStrategies(strategies,query).map(s=>s.id);
      assert.deepEqual(listStrategies(db,query).map(s=>s.id),expected,query);
    }
    assert.deepEqual(listStrategies(db,'range','Reversal').map(s=>s.id),filterStrategies(strategies,'range','Reversal').map(s=>s.id));
    assert.deepEqual(listStrategies(db,'','missing'),[]);
  } finally { db.close(); }
});
test('FTS index follows updates, inserts and deletes',()=>{
  const db=openDatabase(':memory:');
  try {
    migrateDatabase(db);
    db.prepare("UPDATE strategies SET summary=? WHERE id=?").run('unique-query-needle','vwap');
    assert.equal(listStrategies(db,'unique-query-needle')[0].id,'vwap');
    db.prepare("UPDATE strategies SET summary=? WHERE id=?").run('replacement-marker','vwap');
    assert.equal(listStrategies(db,'unique-query-needle').length,0);
    assert.equal(listStrategies(db,'replacement-marker')[0].id,'vwap');
    db.prepare("DELETE FROM strategies WHERE id=?").run('vwap');
    assert.equal(listStrategies(db,'replacement-marker').length,0);
    migrateDatabase(db);
    assert.equal(listStrategies(db,'VWAP').some(s=>s.id==='vwap'),true);
    db.exec("INSERT INTO strategies_search(strategies_search,rank) VALUES('integrity-check',1);");
  } finally { db.close(); }
});
