import { FoveatedRenderer as BaselineRenderer } from './foveated-renderer-baseline.js';
import { buildField, normalizeSettings } from './resolution-zones.js';
import { resizeCanvas } from '../frame-capture.js';

// Same quality field and blending equations as the preserved reference implementation.
// Cached fields and bounded high-quality passes eliminate redundant Canvas work.
export class FoveatedRenderer extends BaselineRenderer {
  constructor() { super(); this.optimized=true; this.fields=new Map(); }
  render(source,target,settings,focus,state,regions=state.regions,decorate=true) {
    if(!this.optimized)return super.render(source,target,settings,focus,state,regions,decorate);
    const start=performance.now(),w=source.width,h=source.height,s=normalizeSettings(settings);
    const key=JSON.stringify([w,h,s,s.geometry==='vertical'||s.geometry==='uniform'?null:focus,s.geometry==='gameplay-aware'?regions:null,s.protectHud?state.hud:null]);
    let cached=this.fields.get(s.geometry),field;
    if(cached?.key===key)field=cached.field;
    else {field=buildField(w,h,focus,s,regions,state.hud,24,cached?.field.values);this.fields.set(s.geometry,{key,field});}
    resizeCanvas(target,w,h);const ctx=target.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);
    if(s.geometry==='uniform')ctx.drawImage(source,0,0);
    else {
      [s.peripheral,s.middle,s.high].forEach((scale,i)=>{const buffer=resizeCanvas(this.buffers[i],Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));const c=buffer.getContext('2d');c.imageSmoothingEnabled=true;c.drawImage(source,0,0,buffer.width,buffer.height);});
      ctx.imageSmoothingEnabled=false;ctx.drawImage(this.buffers[0],0,0,w,h);
      resizeCanvas(this.layer,w,h);resizeCanvas(this.mask,field.cols,field.rows);
      const layer=this.layer.getContext('2d'),mask=this.mask.getContext('2d');
      if(!this.maskPixels||this.maskPixels.width!==field.cols||this.maskPixels.height!==field.rows)this.maskPixels=mask.createImageData(field.cols,field.rows);
      for(let pass=1;pass<=2;pass++) {
        const bytes=this.maskPixels.data,lo=pass===1?s.peripheral:s.middle,hi=pass===1?s.middle:s.high;
        let left=field.cols,top=field.rows,right=0,bottom=0;
        for(let i=0;i<field.values.length;i++) {const alpha=Math.round(255*Math.max(0,Math.min(1,(field.values[i]-lo)/Math.max(1e-9,hi-lo))));bytes[i*4]=bytes[i*4+1]=bytes[i*4+2]=255;bytes[i*4+3]=alpha;if(alpha){const x=i%field.cols,y=Math.floor(i/field.cols);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}}
        if(!right||!bottom)continue;
        // Two grid cells include all interpolation support at a smoothly scaled mask edge.
        const pad=s.smooth?2:0,x=Math.max(0,(left-pad)*field.step),y=Math.max(0,(top-pad)*field.step),rw=Math.min(w,(right+pad)*field.step)-x,rh=Math.min(h,(bottom+pad)*field.step)-y;
        mask.putImageData(this.maskPixels,0,0);layer.save();layer.setTransform(1,0,0,1,0,0);layer.beginPath();layer.rect(x,y,rw,rh);layer.clip();layer.globalCompositeOperation='source-over';layer.clearRect(x,y,rw,rh);layer.imageSmoothingEnabled=false;layer.drawImage(this.buffers[pass],0,0,w,h);
        layer.globalCompositeOperation='destination-in';layer.imageSmoothingEnabled=!!s.smooth;layer.drawImage(this.mask,0,0,field.cols*field.step,field.rows*field.step);layer.restore();
        ctx.drawImage(this.layer,x,y,rw,rh,x,y,rw,rh);
      }
    }
    if(decorate&&s.geometry!=='uniform')this.decorate(ctx,field,focus,state,regions);
    if(s.protectHud)for(const r of state.hud)ctx.drawImage(source,r.x,r.y,r.w,r.h,r.x,r.y,r.w,r.h);
    return {...field,processingMs:performance.now()-start,implementation:'cached quality fields and bounded Canvas passes'};
  }
  destroy(){super.destroy();this.fields.clear();}
}
