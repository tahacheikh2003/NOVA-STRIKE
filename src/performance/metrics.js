import { statistics } from '../multimedia/quality-metrics.js';
export function frameMetrics(intervals,budget=1000/60) {
  const s=statistics(intervals);if(!intervals.length)return {...s,currentFps:null,low1Fps:null,drops:0,stabilityCv:null};
  const slow=[...intervals].sort((a,b)=>b-a).slice(0,Math.max(1,Math.ceil(intervals.length*.01)));
  const variance=intervals.reduce((n,v)=>n+(v-s.mean)**2,0)/intervals.length;
  return {...s,currentFps:1000/intervals.at(-1),low1Fps:1000/(slow.reduce((n,v)=>n+v,0)/slow.length),drops:intervals.filter(v=>v>budget*1.5).length,stabilityCv:100*Math.sqrt(variance)/s.mean};
}
export function improvement(baseline,value) {
  const relative=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a!==0?100*(a-b)/a:null;
  return {cpuPercent:relative(baseline?.cpu.mean,value.cpu.mean),frameTimePercent:relative(baseline?.frame.mean,value.frame.mean),fpsPercent:Number.isFinite(baseline?.frame.fps)&&baseline.frame.fps>0?100*(value.frame.fps/baseline.frame.fps-1):null,stabilityPercent:relative(baseline?.frame.stabilityCv,value.frame.stabilityCv)};
}
export function seededRandom(seed) {let state=seed>>>0;return()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};}
