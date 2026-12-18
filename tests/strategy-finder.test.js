import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateScenario,initialFinder,finderFields} from '../shared/strategy-finder.js';
import {strategies} from '../shared/catalog.js';
import {parseRoute} from '../shared/routes.js';

test('root defaults to selector; reference and detail routes are preserved',()=>{
  assert.deepEqual(parseRoute(''),{page:'scenarios',id:''});
  assert.deepEqual(parseRoute('#scenarios/reference'),{page:'scenarios',id:'reference'});
  assert.deepEqual(parseRoute('#strategies/prior-day'),{page:'strategies',id:'prior-day'});
});
test('the compact selector contains four choices and an unchecked news checkbox',()=>{
  assert.deepEqual(finderFields.map(f=>f.id),['open','trend','vwap','action']);
  assert.equal(initialFinder.news,false);
  assert.equal(evaluateScenario(initialFinder).primary,null);
});
test('outside open and aligned trend/VWAP match prior-day retest and five-minute range',()=>{
  for(const [open,trend,vwap,preference] of [['above','bullish','above','Bullish'],['below','bearish','below','Bearish']]) {
    const result=evaluateScenario({open,trend,vwap,action:'retest'});
    assert.equal(result.primary,'prior-day');
    assert.match(result.direction,new RegExp(preference));
    assert.equal(result.openingRange,'5-minute opening range');
    assert.equal(result.related,'order-block');
  }
});
test('inside range prefers 15-5-1 and requires a full range and acceptance',()=>{
  const result=evaluateScenario({open:'inside',trend:'bullish',vwap:'above',action:'retest'});
  assert.equal(result.primary,'15-5-1');
  assert.equal(result.openingRange,'15-5-1 opening range');
  assert.ok(result.requirements.some(item=>item.includes('5-minute close outside')));
});
test('extended gap or running without retest leads to first-pullback study',()=>{
  for(const input of [{open:'extended',action:'retest'},{open:'above',action:'running'}]) {
    const result=evaluateScenario({...input,trend:'bullish',vwap:'above'});
    assert.equal(result.primary,'first-pullback');
    assert.match(result.strategy,/wait/);
  }
});
test('failed outside breakout classifies a box reversal with mirrored direction',()=>{
  for(const [open,vwap,preference] of [['above','below','Bearish'],['below','above','Bullish']]) {
    const result=evaluateScenario({open,trend:'range',vwap,action:'failed'});
    assert.equal(result.primary,'box');
    assert.match(result.direction,new RegExp(preference));
  }
});
test('VWAP or HTF conflict stays neutral and news adds caution',()=>{
  const result=evaluateScenario({open:'above',trend:'bearish',vwap:'below',action:'retest',news:true});
  assert.match(result.direction,/Neutral/);
  assert.ok(result.requirements.some(item=>item.includes('news')));
  assert.ok(result.requirements.some(item=>item.includes('VWAP')));
  assert.ok(result.requirements.some(item=>item.includes('higher-timeframe')));
});
test('all 144 combinations only link valid indexed strategies and include execution requirements',()=>{
  const ids=new Set(strategies.map(s=>s.id));
  for(const [open] of finderFields[0].options) for(const [trend] of finderFields[1].options) for(const [vwap] of finderFields[2].options) for(const [action] of finderFields[3].options) {
    const result=evaluateScenario({open,trend,vwap,action});
    assert.ok(result.strategy);
    assert.ok(!result.primary||ids.has(result.primary));
    assert.ok(!result.related||ids.has(result.related));
    assert.ok(result.requirements.length>0);
  }
});
