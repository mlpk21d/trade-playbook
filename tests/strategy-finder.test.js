import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateScenario, initialFinder, finderFields} from '../shared/strategy-finder.js';
import {strategies} from '../shared/catalog.js';
import {parseRoute} from '../shared/routes.js';

const ready = {
  daily:'bullish', trend:'bullish', open:'above', phase:'after15', direction:'bullish',
  vwap:'above', level:'prior-day', reaction:'confirmed', acceptance:'yes',
  news:'clear', risk:'defined'
};
const find=overrides=>evaluateScenario({...ready,...overrides});

test('root and unknown routes default to Strategy Finder; reference and details are deep linkable',()=>{
  assert.deepEqual(parseRoute(''),{page:'scenarios',id:''});
  assert.deepEqual(parseRoute('#nope'),{page:'scenarios',id:''});
  assert.deepEqual(parseRoute('#scenarios/reference'),{page:'scenarios',id:'reference'});
  assert.deepEqual(parseRoute('#strategies/prior-day'),{page:'strategies',id:'prior-day'});
  assert.deepEqual(parseRoute('#checklist'),{page:'checklist',id:''});
});

test('unknown and invalid inputs cannot produce a confirmed match',()=>{
  const result=evaluateScenario(initialFinder);
  assert.equal(result.primary,null);
  assert.equal(result.status,'waiting');
  assert.ok(result.waiting.length>0);
  assert.equal(find({news:'invalid'}).status,'waiting');
  assert.equal(find({daily:'unknown'}).status,'waiting');
});
test('prior-day retest matches only with close and confirmation',()=>{
  const result=find({});
  assert.equal(result.primary,'prior-day');
  assert.equal(result.status,'matched');
  assert.equal(find({acceptance:'no'}).status,'waiting');
  assert.equal(find({reaction:'break'}).status,'waiting');
  assert.equal(find({reaction:'retest'}).status,'waiting');
});
test('inside/choppy opening favors 15-5-1 and cannot skip its range or acceptance',()=>{
  const result=find({open:'inside',trend:'range',level:'five-minute-or',phase:'first15'});
  assert.equal(result.primary,'15-5-1');
  assert.equal(result.status,'waiting');
  assert.ok(result.waiting.some(item=>item.includes('9:45')));
  assert.equal(find({open:'inside',trend:'range',level:'15-5-1',acceptance:'no'}).status,'waiting');
  assert.equal(find({open:'inside',trend:'range',level:'15-5-1'}).status,'matched');
});
test('opening range cannot match before its candle completes',()=>{
  assert.equal(find({phase:'first5',level:'five-minute-or'}).status,'waiting');
  assert.equal(find({phase:'pre',level:'15-5-1'}).status,'waiting');
});
test('bearish gap and continuation can match; conflict with yesterday is informational',()=>{
  const result=find({open:'below',trend:'bearish',direction:'bearish',vwap:'below'});
  assert.equal(result.status,'matched');
  assert.equal(result.direction,'bearish');
  assert.ok(result.notes.some(item=>item.includes('opening location conflicts')));
});
test('VWAP, news, insufficient risk and opposite HTF block a match',()=>{
  for(const conditions of [{vwap:'below'},{news:'imminent'},{risk:'insufficient'},{trend:'bearish'}]) {
    assert.equal(find(conditions).status,'blocked');
  }
  assert.equal(find({vwap:'at'}).status,'waiting');
  assert.equal(find({phase:'late'}).status,'waiting');
});
test('extended moves wait for pullback instead of chasing',()=>{
  const result=find({reaction:'extended'});
  assert.equal(result.primary,'first-pullback');
  assert.equal(result.status,'waiting');
});
test('failed prior-day break points to reversal/reclaim and requires confirmation',()=>{
  const result=find({reaction:'failed'});
  assert.equal(result.primary,'box');
  assert.equal(result.status,'waiting');
  assert.equal(find({reaction:'reversal',level:'prior-day'}).status,'matched');
  assert.equal(find({reaction:'reversal',level:'first-pullback'}).status,'waiting');
});
test('all rule outcomes reference actual indexed strategy IDs',()=>{
  const ids=new Set(strategies.map(item=>item.id));
  for (const [level] of finderFields.find(field=>field.id==='level').options) {
    for (const [reaction] of finderFields.find(field=>field.id==='reaction').options) {
      const result=find({level,reaction});
      if(result.primary) assert.ok(ids.has(result.primary),result.primary);
      assert.ok(result.alternatives.every(id=>ids.has(id)));
      assert.ok(!result.alternatives.includes(result.primary));
    }
  }
});
