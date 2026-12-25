import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, normalizeSettings, qualityAt, buildField } from '../src/multimedia/foveated/resolution-zones.js';
import { TemporalRegions, resolveFocus, pointerFocus } from '../src/multimedia/foveated/focus-controller.js';
import { AdaptiveController } from '../src/multimedia/foveated/adaptive-controller.js';
import { qualityMetrics, statistics } from '../src/multimedia/quality-metrics.js';
import { buildImportanceMap, partitionTiles } from '../src/multimedia/roi/importance-map.js';
import { searchBytes } from '../src/multimedia/roi/comparison-runner.js';
const settings = patch => normalizeSettings({ ...DEFAULTS, protectHud: false, ...patch });
test('RGB metric known cases, empty masks and dimensions',()=>{
  const black=new Uint8ClampedArray([0,0,0,255]),white=new Uint8ClampedArray([255,255,255,255]);
  assert.equal(qualityMetrics(black,black).global.psnr,Infinity);
  assert.equal(qualityMetrics(black,white).global.mse,65025);assert.equal(qualityMetrics(black,white).global.psnr,0);
  assert.equal(qualityMetrics(black,white,new Uint8Array(1)).high.mse,null);
  assert.throws(()=>qualityMetrics(black,new Uint8ClampedArray(8)));
});
test('default discrete vertical zones and theoretical sample model',()=>{
  const s=settings({geometry:'vertical',smooth:false}),focus={x:.5,y:.5};
  assert.equal(qualityAt(50,10,100,100,focus,s),.25);assert.equal(qualityAt(50,50,100,100,focus,s),.5);assert.equal(qualityAt(50,90,100,100,focus,s),1);
  const field=buildField(1350,1920,focus,s);assert(Math.abs(field.reduction-54.375)<1e-8);
  assert.deepEqual(field.fractions,[.35,.35,.3]);
});
test('player-relative high band follows player vertically; corridor follows focus',()=>{
  const s=settings({geometry:'player-vertical',smooth:false});
  assert.equal(qualityAt(30,20,100,100,{x:.5,y:.2},s),1);
  assert.equal(qualityAt(30,20,100,100,{x:.5,y:.8},s),.25);
  const d=settings({geometry:'directional',smooth:false});
  assert.equal(qualityAt(50,40,100,100,{x:.5,y:.8},d),1);
  assert.equal(qualityAt(95,40,100,100,{x:.5,y:.8},d),.25);
  assert.equal(qualityAt(80,40,100,100,{x:.8,y:.8},d),1);
});
test('clipped radial zones, full frame coverage and overlapping region union',()=>{
  const s=settings({geometry:'radial',smooth:false});
  const center=buildField(300,300,{x:.5,y:.5},s,[],[],3),edge=buildField(300,300,{x:0,y:0},s,[],[],3);
  assert(edge.areas[0]<center.areas[0]);assert.equal(edge.areas.reduce((a,b)=>a+b),90000);
  const g=settings({geometry:'gameplay-aware'}),r={id:1,x:150,y:150,radius:60,weight:1};
  const one=buildField(300,300,{x:.1,y:.9},g,[r]),two=buildField(300,300,{x:.1,y:.9},g,[r,{...r,id:2}]);
  assert.equal(one.samples,two.samples);assert.equal(one.areas.reduce((a,b)=>a+b),90000);
});
test('smooth quality continuity and exact full-quality HUD membership',()=>{
  const s=settings({geometry:'vertical',smooth:true,protectHud:true}),focus={x:.5,y:.5};
  const a=qualityAt(20,29.99,100,100,focus,s),b=qualityAt(20,30.01,100,100,focus,s);assert(Math.abs(a-b)<.01);
  assert.equal(qualityAt(5,5,100,100,focus,s,[],[{x:0,y:0,w:10,h:10}]),1);
  const uniform=buildField(137,79,focus,settings({geometry:'uniform'}));assert.equal(uniform.reduction,0);
});
test('focus coordinate conversion, border handling and predictive clamping',()=>{
  const canvas={getBoundingClientRect:()=>({left:10,top:20,width:204,height:404}),offsetWidth:204,offsetHeight:404,clientWidth:200,clientHeight:400,clientLeft:2,clientTop:2};
  assert.deepEqual(pointerFocus({clientX:112,clientY:222},canvas),{x:.5,y:.5});
  const state={width:100,height:100,player:{x:50,y:20,vx:500,vy:-500}};
  assert.deepEqual(resolveFocus('predictive',state,{x:0,y:0},.5),{x:1,y:0});
  assert.deepEqual(resolveFocus('player',state,{}),{x:.5,y:.2});
  const old = globalThis.getComputedStyle;
  try {
    globalThis.getComputedStyle = () => ({objectFit:'contain'});
    const letterboxed = {getBoundingClientRect:()=>({left:0,top:0,width:400,height:400}),offsetWidth:400,offsetHeight:400,clientWidth:400,clientHeight:400,clientLeft:0,clientTop:0,width:100,height:200};
    assert.deepEqual(pointerFocus({clientX:100,clientY:200},letterboxed),{x:0,y:.5});
    assert.deepEqual(pointerFocus({clientX:300,clientY:200},letterboxed),{x:1,y:.5});
  } finally { if(old)globalThis.getComputedStyle=old;else delete globalThis.getComputedStyle; }
});
test('temporal importance eases in and out; adaptive hysteresis and bounds',()=>{
  const temporal=new TemporalRegions(),r={id:1,x:10,y:10,radius:5,weight:1};
  const first=temporal.update([r],16)[0].weight;assert(first>0&&first<.2);
  const next=temporal.update([r],16)[0].weight;assert(next>first);
  assert(temporal.update([],16)[0].weight<next);
  const adaptive=new AdaptiveController(),s=settings({tracking:'adaptive'});let current=s;
  for(let i=0;i<19;i++)current=adaptive.update(40,i*100,s);assert.equal(current,s);
  current=adaptive.update(40,2000,s);assert(current.inner<s.inner&&current.peripheral<s.peripheral);
  const again=adaptive.update(40,2100,current);assert.equal(again,current);
});
test('ROI highest-priority union, empty masks and partial edge tiles',()=>{
  const map=buildImportanceMap(10,10,[{x:0,y:0,w:5,h:5,priority:1},{x:2,y:2,w:5,h:5,priority:2}]);
  assert.deepEqual(map.areas,[59,16,25]);assert.equal(map.mask[22],2);
  assert.deepEqual(buildImportanceMap(10,10,[]).areas,[100,0,0]);
  const partition=partitionTiles(135,70,64,new Uint8Array(135*70));
  assert.equal(partition.tiles.length,6);assert.equal(partition.tiles.at(-1).w,7);assert.equal(partition.tiles.at(-1).h,6);assert.equal(partition.areas[0],9450);
});
test('bounded byte-budget search reports infeasible targets, statistics are correct',async()=>{
  const result=await searchBytes(async q=>({blob:{size:1000+Math.round(q*100)}}),10,{iterations:3});
  assert.equal(result.matched,false);assert(result.deviation>90);
  assert.equal(statistics([1,2,3,4]).median,2.5);assert.equal(statistics([]).mean,null);
});

import { frameMetrics, improvement, seededRandom } from '../src/performance/metrics.js';
test('frame benchmark definitions, empty samples and unbiased negative improvements',()=>{const m=frameMetrics([10,20,30,40]);assert.equal(m.fps,40);assert.equal(m.currentFps,25);assert.equal(m.low1Fps,25);assert.equal(m.drops,2);assert.equal(m.p95,40);assert.equal(frameMetrics([]).low1Fps,null);const base={cpu:{mean:10},frame:{mean:20,fps:50,stabilityCv:10}},value={cpu:{mean:12},frame:{mean:25,fps:40,stabilityCv:20}};const delta=improvement(base,value);assert.equal(delta.cpuPercent,-20);assert.equal(delta.frameTimePercent,-25);assert(Math.abs(delta.fpsPercent+20)<1e-10);assert.equal(delta.stabilityPercent,-100);const a=seededRandom(123),b=seededRandom(123),c=seededRandom(124);assert.deepEqual(Array.from({length:50},()=>a()),Array.from({length:50},()=>b()));assert.notEqual(seededRandom(123)(),c());});
