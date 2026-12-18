import test from 'node:test';
import assert from 'node:assert/strict';
import {strategies} from '../shared/catalog.js';
import {strategyCharts} from '../shared/strategy-charts.js';

const inDomain=value=>Number.isFinite(value)&&value>=0&&value<=100;
const pair=value=>Array.isArray(value)&&value.length===2&&value.every(label=>typeof label==='string'&&label.length>0);

test('each strategy has exactly one distinct chart with directional labels',()=>{
  assert.deepEqual(Object.keys(strategyCharts).sort(),strategies.map(s=>s.id).sort());
  assert.equal(new Set(Object.values(strategyCharts).map(s=>s.prices.join(','))).size,strategies.length);
  for(const [id,chart] of Object.entries(strategyCharts)){
    assert.ok(chart.title&&chart.caption,id);
    assert.ok(chart.prices.length>=8&&chart.prices.every(inDomain),id);
    assert.ok(chart.marks.length>=3,id);
    for(const marker of chart.marks){
      assert.ok(Number.isInteger(marker.index)&&marker.index>=0&&marker.index<chart.prices.length,id);
      assert.ok(pair(marker.labels),id);
      assert.ok(['above','below'].includes(marker.placement),id);
    }
  }
});

test('all levels, zones, indicator paths and candles are within chart bounds',()=>{
  for(const [id,chart] of Object.entries(strategyCharts)){
    for(const level of chart.levels){
      assert.ok(inDomain(level.value)&&inDomain(100-level.value),id);
      assert.ok(pair(level.labels),id);
    }
    if(chart.zone){
      const z=chart.zone;
      assert.ok(z.start>=0&&z.end<chart.prices.length&&z.start<=z.end,id);
      assert.ok(inDomain(z.low)&&inDomain(z.high)&&z.low<z.high,id);
      assert.ok(pair(z.labels),id);
    }
    if(chart.divider) assert.ok(chart.divider.index>=0&&chart.divider.index<chart.prices.length,id);
    for(const line of chart.indicators||[]){
      assert.equal(line.values.length,chart.prices.length,id);
      assert.ok(line.values.every(inDomain),id);
    }
    for(const c of chart.candles||[]){
      assert.ok(c.index>=0&&c.index<chart.prices.length,id);
      assert.ok([c.o,c.h,c.l,c.c].every(inDomain),id);
      assert.ok(c.h>=Math.max(c.o,c.c)&&c.l<=Math.min(c.o,c.c),id);
      assert.equal(c.c,chart.prices[c.index],id);
    }
  }
});

test('FVG has a real first-to-third candle gap, and the three-bar confirmation closes beyond the second candle',()=>{
  const [a,,c]=strategyCharts.fvg.candles;
  assert.ok(a.h<c.l);
  assert.equal(strategyCharts.fvg.zone.low,a.h);
  assert.equal(strategyCharts.fvg.zone.high,c.l);
  const [,reaction,confirm]=strategyCharts['three-bar'].candles;
  assert.ok(confirm.c>reaction.h);
});

test('opening range levels and prior-day examples mirror their labels',()=>{
  const five=strategyCharts['five-minute-or'];
  const fifteen=strategyCharts['15-5-1'];
  assert.deepEqual(five.levels[0].labels,['5m OR high','5m OR low']);
  assert.deepEqual(fifteen.levels[0].labels,['15m OR high','15m OR low']);
  assert.deepEqual(strategyCharts['prior-day'].levels[0].labels,['PDH','PDL']);
  assert.equal(Math.max(...five.prices.slice(0,five.zone.end+1)),five.zone.high);
  assert.equal(Math.min(...five.prices.slice(0,five.zone.end+1)),five.zone.low);
  assert.equal(Math.max(...fifteen.prices.slice(0,fifteen.zone.end+1)),fifteen.zone.high);
  assert.equal(Math.min(...fifteen.prices.slice(0,fifteen.zone.end+1)),fifteen.zone.low);
});
