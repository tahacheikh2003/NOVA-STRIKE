const {chromium}=require('./runtime.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');
const output=path.join(__dirname,'../../docs/validation');
const screenshotOutput=path.join(__dirname,'../../docs/screenshots');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 page.setDefaultTimeout(180000);const errors=[],checks=[],logs=[];
const openLab = async () => { if (await page.locator('#nova-menu:not([hidden])').count()) { if (!(await page.locator('[data-nav="lab-foveation"]').count())) { await page.locator('[data-nav="home"]').first().click(); await page.locator('[data-nav="labs"]').click(); } await page.locator('[data-nav="lab-foveation"]').click(); } else await page.locator('#advanced-lab-launch').click(); };
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('LABSTATUS'))console.log(m.type(),m.text());logs.push({type:m.type(),text:m.text()});});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url()).pathname,f=path.join(root,u==='/'?'index.html':u);
  if(!fs.existsSync(f))return route.fulfill({status:404,body:''});
  let body=fs.readFileSync(f);if(u==='/src/main.js')body=body.toString()+'\nwindow.testGame=game;';
  const types={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.gif':'image/gif','.wav':'audio/wav'};
  return route.fulfill({body,contentType:types[path.extname(f)]||'application/octet-stream'});
 });
 const pass=t=>{checks.push(t);console.log('PASS',t)};
 await page.goto('http://nova.test/');await page.waitForFunction(()=>window.testGame?.scene.isActive('MenuScene'));
 await page.evaluate(()=>{window.g=window.testGame;window.lab=g.advancedLab;});
 assert.equal(await page.locator('[data-nav="labs"]').count(),1);
 await openLab();
 await page.waitForSelector('#advanced-lab');
 await page.waitForFunction(()=>lab.state?.scene==='LabDemoScene' && lab.frameId>0);
 await page.evaluate(()=>new MutationObserver(()=>console.log('LABSTATUS',document.querySelector('#advanced-lab .status')?.textContent)).observe(document.querySelector('#advanced-lab .status'),{childList:true}));
 pass('Main menu lab entry launches controlled scenario with current HD assets');
 await page.locator('[data-action="freeze"]').click();
 await page.waitForTimeout(150);
 const frameId=await page.evaluate(()=>lab.frameId);
 await page.locator('#lab-all').check();await page.waitForFunction(()=>document.querySelectorAll('[data-output]').length===6 && [...document.querySelectorAll('[data-output]')].every(c=>c.width===1350));
 assert(await page.evaluate(()=>{
  const source=lab.source.getContext('2d').getImageData(0,0,lab.source.width,lab.source.height).data;
  const uniform=document.querySelector('[data-output="uniform"]').getContext('2d').getImageData(0,0,lab.source.width,lab.source.height).data;
  for(let i=0;i<source.length;i++)if(source[i]!==uniform[i])return false;return true;
 }));
 assert.equal(await page.evaluate(()=>lab.frameId),frameId);
 for(const mode of ['uniform','radial','vertical','player-vertical','directional','gameplay-aware']){
  await page.locator('[data-setting="geometry"]').selectOption(mode);
  await page.waitForFunction(mode=>lab.settings.geometry===mode && lab.lastEstimate?.settings.geometry===mode,mode);
 }
 pass('Six geometries compare the same frozen HD source; uniform baseline is pixel-identical');
 await page.locator('#lab-all').uncheck();await page.locator('[data-setting="geometry"]').selectOption('player-vertical');
 for(const track of ['fixed','player','mouse','adaptive','predictive']){await page.locator('[data-setting="tracking"]').selectOption(track);assert.equal(await page.evaluate(()=>lab.settings.tracking),track);}
 await page.locator('[data-setting="tracking"]').selectOption('player');
 await page.locator('[data-action="freeze"]').click();
 await page.waitForFunction(()=>!lab.frozen && Math.abs(lab.focus.y-lab.state.player.y/lab.state.height)<1e-5);
 const before=await page.evaluate(()=>lab.focus.y);await page.locator('[data-output="player-vertical"]').click();await page.keyboard.down('ArrowUp');await page.waitForTimeout(450);await page.keyboard.up('ArrowUp');await page.waitForTimeout(150);
 const movementAfter=await page.evaluate(()=>({focus:lab.focus.y,player:lab.state.player,position:g.scene.keys.LabDemoScene.player.y,velocity:g.scene.keys.LabDemoScene.player.body.velocity.y,active:g.scene.keys.LabDemoScene.sys.isActive()}));
 assert(movementAfter.focus<before-.001,JSON.stringify({before,after:movementAfter}));
 await page.locator('[data-setting="tracking"]').selectOption('mouse');
 const view=page.locator('[data-output="player-vertical"]');await view.scrollIntoViewIfNeeded();const b=await view.evaluate(c=>{const r=c.getBoundingClientRect(),scale=Math.min(c.clientWidth/c.width,c.clientHeight/c.height),w=c.width*scale,h=c.height*scale;return {x:r.left+c.clientLeft+(c.clientWidth-w)/2,y:r.top+c.clientTop+(c.clientHeight-h)/2,w,h};});await page.mouse.move(b.x+b.w*.8,b.y+b.h*.2);await page.waitForTimeout(150);
 const pointer=await page.evaluate(()=>lab.focus);assert(Math.abs(pointer.x-.8)<.015 && Math.abs(pointer.y-.2)<.015,JSON.stringify(pointer));
 await page.setViewportSize({width:1280,height:900});await page.waitForTimeout(200);
 assert.deepEqual(await page.evaluate(()=>[lab.source.width,lab.source.height,g.scale.width,g.scale.height]),[1350,1920,450,640]);
 await page.locator('[data-setting="tracking"]').selectOption('player');
 await page.locator('[data-setting="geometry"]').selectOption('gameplay-aware');await page.locator('[data-setting="heatmap"]').check();
 await page.waitForTimeout(150);await page.evaluate(()=>document.querySelector('#advanced-lab').scrollTop=0);await page.screenshot({path:path.join(screenshotOutput,'advanced-lab-foveation.png'),fullPage:false});
 pass('Fixed/player/mouse/adaptive/predictive tracking, moving vertical bands, pointer mapping and resize');
 await page.locator('[data-tab="roi"]').click();await page.locator('[data-action="capture"]').click();const roiFrameId=await page.evaluate(()=>lab.roiFrameId);
 await page.locator('[data-action="compress"]').click();
 await page.waitForFunction(()=>lab.compression?.rows.length===3 || document.querySelector('#advanced-lab .status').textContent.startsWith('Experiment error:'));
 assert(await page.evaluate(()=>!!lab.compression),await page.locator('#advanced-lab .status').textContent());
 const measurements=await page.evaluate(()=>({frameId:lab.roiFrameId,width:lab.compression.width,height:lab.compression.height,pngBytes:lab.compression.png.size,rows:lab.results().roi.rows}));
 assert.equal(measurements.frameId,roiFrameId);assert.deepEqual([measurements.width,measurements.height],[1350,1920]);
 for(const r of measurements.rows){assert(r.bytes>0&&r.encodeMs>0&&r.decodeMs>0);assert(Number.isFinite(r.metrics.global.mse));assert(Number.isFinite(r.metrics.high.psnr));}
 assert(await page.evaluate(()=>{const r=lab.compression.rows.find(r=>r.kind==='roi');return r.payloadBytes+r.metadataBytes===r.blob.size;}));
 await page.evaluate(async()=>{
  const {decodePackage}=await import('/src/multimedia/roi/tile-encoder.js');
  const result=lab.compression.rows.find(r=>r.kind==='roi');const decoded=await decodePackage(await result.blob.arrayBuffer());
  const a=result.canvas.getContext('2d').getImageData(0,0,1350,1920).data,b=decoded.canvas.getContext('2d').getImageData(0,0,1350,1920).data;
  for(let i=0;i<a.length;i+=997)if(a[i]!==b[i])throw Error('Independent package decode differs');
  let rejected=false;try{await decodePackage(new Blob(['invalid']));}catch{rejected=true;}if(!rejected)throw Error('Invalid package accepted');
 });
 await page.locator('#roi-error').check();await page.locator('#roi-tiles').check();await page.locator('#roi-zoom').fill('2');
 await page.screenshot({path:path.join(screenshotOutput,'advanced-lab-roi.png'),fullPage:false});
 pass('Actual PNG/JPEG/tiled/ROI encoding, regional metrics, full metadata bytes, independent package decoding, error and tile views');
 const rateControl=await page.evaluate(async()=>{
  const {makeCanvas}=await import('/src/multimedia/frame-capture.js');
  const {runCompression}=await import('/src/multimedia/roi/comparison-runner.js');
  const {buildImportanceMap}=await import('/src/multimedia/roi/importance-map.js');
  const scene=g.scene.keys.LabDemoScene,active=scene.sys.isActive(),visible=scene.sys.settings.visible;lab.encoding=true;scene.scene.pause();scene.scene.setVisible(false);
  const source=makeCanvas(225,320);source.getContext('2d').drawImage(lab.roiSource,0,0,225,320);
  const regions=lab.roiState.objects.map(o=>({...o.bounds,x:o.bounds.x/6,y:o.bounds.y/6,w:o.bounds.w/6,h:o.bounds.h/6,priority:o.type==='effect'?1:2}));
  const importance=buildImportanceMap(225,320,regions);
  try{
   const defaults={tileSize:64,qualities:[.15,.6,.95],quality:.5};
   const base=await runCompression(source,importance,{...defaults,mode:'settings'});
   const target=base.rows[0].bytes;
   const budget=await runCompression(source,importance,{...defaults,mode:'budget',target});
   const quality=await runCompression(source,importance,{...defaults,mode:'roi-psnr'});
   const impossible=await runCompression(source,importance,{...defaults,mode:'budget',target:1});
   return {fixture:'225x320 downsample of the current captured HD asset frame; functional tests, not performance benchmark',target,
    budget:budget.rows.map(r=>({kind:r.kind,bytes:r.bytes,matched:r.matched,deviation:r.deviation})),
    quality:quality.rows.map(r=>({kind:r.kind,matched:r.matched,psnr:r.metrics.high.psnr,deviation:r.psnrDeviation??0})),
    impossible:impossible.rows.map(r=>({kind:r.kind,bytes:r.bytes,matched:r.matched}))};
  }finally{source.width=source.height=1;scene.scene.setVisible(visible);if(active)scene.scene.resume();lab.encoding=false;lab.dirty=true;lab.monitor.reset();}
 });
 for(const row of rateControl.budget)assert.equal(row.matched,Math.abs(row.bytes-rateControl.target)/rateControl.target<=.05);
 for(const row of rateControl.quality)if(row.matched)assert(Math.abs(row.deviation)<=.5);
 assert(rateControl.impossible.every(r=>r.matched===false));
 fs.writeFileSync(path.join(output,'advanced-lab-rate-control-tests.json'),JSON.stringify(rateControl,null,2));
 pass('Measured equal-byte and equal-ROI-PSNR searches; real infeasible budgets remain unmatched (current-asset reduced functional fixture)');
 await page.locator('[data-tab="benchmark"]').click();await page.locator('[data-action="quick-bench"]').click();
 await page.waitForFunction(()=>lab.benchResults.length===6 && !lab.benchmarking);
 const benchmark=await page.evaluate(()=>lab.benchResults);for(const r of benchmark){assert(r.cpu.count>0&&r.cpu.mean>0&&r.cpu.p95>0);assert(r.interval.count>0);}
 assert(await page.evaluate(()=>g.scene.keys.LabDemoScene.sys.isActive() && g.scene.keys.LabDemoScene.sys.settings.visible));
 await page.locator('#bench-warmup').fill('0.05');await page.locator('#bench-seconds').fill('0.25');await page.locator('#bench-trials').fill('2');
 await page.locator('[data-action="benchmark"]').click();await page.waitForFunction(()=>lab.benchResults.length===12&&!lab.benchmarking);
 const repeatResults=await page.evaluate(()=>lab.benchResults);assert(repeatResults.every(r=>r.cpu.count>0));
 fs.writeFileSync(path.join(output,'advanced-lab-repeated-benchmark.json'),JSON.stringify(repeatResults,null,2));
 pass('Repeated benchmark path: two measured trials for all six geometries on one shared frozen state');
 await page.locator('[data-action="benchmark"]').click();await page.waitForTimeout(150);await page.locator('[data-panel="benchmark"] [data-action="cancel"]').click();await page.waitForFunction(()=>!lab.benchmarking && g.scene.keys.LabDemoScene.sys.isActive() && g.scene.keys.LabDemoScene.sys.settings.visible);
 assert(await page.evaluate(()=>g.scene.keys.LabDemoScene.sys.isActive() && g.scene.keys.LabDemoScene.sys.settings.visible));
 await page.screenshot({path:path.join(screenshotOutput,'advanced-lab-benchmark.png'),fullPage:false});
 pass('Six isolated same-frame benchmarks record measured CPU/rAF data; cancellation restores scene');
 const downloads=[];page.on('download',d=>downloads.push(d));
 await page.locator('[data-action="json"]').click();await page.locator('[data-action="csv"]').click();await page.waitForTimeout(250);
 assert.equal(downloads.length,2);
 for(const d of downloads){const chunks=[];for await(const c of await d.createReadStream())chunks.push(c);const value=Buffer.concat(chunks);fs.writeFileSync(path.join(output,d.suggestedFilename()),value);if(d.suggestedFilename().endsWith('.json'))assert(JSON.parse(value).roi.rows.length===3);else assert(value.toString().includes('benchmark'));}
 pass('JSON and CSV export include actual current-frame results and benchmark conditions');
 await page.locator('[data-tab="roi"]').click();
 const savedPackageEvent=page.waitForEvent('download');await page.locator('[data-action="package"]').click();const savedPackage=await savedPackageEvent;
 const packageChunks=[];for await(const chunk of await savedPackage.createReadStream())packageChunks.push(chunk);const packageBytes=Buffer.concat(packageChunks);
 fs.writeFileSync(path.join(output,'nova-demo.nsroi'),packageBytes);
 await page.locator('#roi-import').setInputFiles({name:'nova-demo.nsroi',mimeType:'application/x-nova-roi',buffer:packageBytes});
 await page.waitForFunction(()=>document.querySelector('#advanced-lab .status').textContent.startsWith('Decoded nova-demo.nsroi'));
 assert.equal(await page.evaluate(()=>lab.compression),null);
 assert.deepEqual(await page.locator('[data-roi-canvas="roi"]').evaluate(c=>[c.width,c.height]),[1350,1920]);
 pass('Downloaded .nsroi package imports through UI without a reference; stale comparison metrics are cleared');
 const counts=await page.evaluate(()=>[g.events.listenerCount('prerender'),g.renderer.listenerCount('postrender'),g.events.listenerCount('postrender')]);
 for(let i=0;i<3;i++){
  await page.locator('[data-action="close"]').click();await page.waitForSelector('#advanced-lab',{state:'detached'});await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
  await openLab();await page.waitForFunction(()=>lab.state?.scene==='LabDemoScene');
 }
 assert.deepEqual(await page.evaluate(()=>[g.events.listenerCount('prerender'),g.renderer.listenerCount('postrender'),g.events.listenerCount('postrender')]),counts);
 await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
 assert.equal(await page.locator('#advanced-lab').count(),0);
 pass('Repeated open/close restores menu without accumulating capture or legacy post-render listeners');
 await page.evaluate(()=>g.scene.keys.MenuScene.scene.start('GameScene'));await page.waitForFunction(()=>g.scene.isActive('GameScene'));
 const press=async key=>{await page.keyboard.press(key);await page.waitForTimeout(100);};
 await press('c');await press('x');await press('r');await press('l');
 await page.waitForFunction(()=>lab.state?.scene==='GameScene');
 assert(await page.evaluate(()=>{
  const a=lab.source.getContext('2d').getImageData(0,0,1350,1920).data,b=g.canvas.getContext('2d').getImageData(0,0,1350,1920).data;
  let cleanColor=false;for(let i=0;i<a.length;i+=4){if(a[i+1]>10||a[i+2]>10)cleanColor=true;if(b[i+1]||b[i+2])return false;}return cleanColor&&g.canvas.style.filter==='grayscale(100%)';
 }));
 await press('l');assert.equal(await page.evaluate(()=>g.canvas.style.filter),'grayscale(100%)');
 await press('c');await press('c');for(let i=0;i<3;i++){await press('x');await press('r');}
 await press('p');assert(await page.evaluate(()=>g.scene.keys.GameScene.physics.world.isPaused));
 await press('l');await page.waitForFunction(()=>lab.state?.scene==='GameScene');await page.locator('[data-action="demo"]').click();
 await page.waitForFunction(()=>lab.state?.scene==='LabDemoScene');await page.locator('[data-action="close"]').click();
 await page.waitForFunction(()=>g.scene.keys.GameScene.sys.isActive());
 assert(await page.evaluate(()=>g.scene.keys.GameScene.physics.world.isPaused && g.scene.keys.GameScene.time.paused));
 await press('p');assert.equal(await page.evaluate(()=>g.scene.keys.GameScene.physics.world.isPaused),false);
 await press('m');await press('m');for(let i=0;i<3;i++)await press('b');await press('v');await page.keyboard.down('Space');await page.waitForTimeout(400);await page.keyboard.up('Space');
 assert(logs.some(l=>l.text.includes('Original Sound'))&&logs.some(l=>l.text.includes('Synthetic Sound'))&&logs.filter(l=>l.text.includes('Sampling Rate:')).length>=3);
 pass('Clean capture excludes legacy RGB/pixelation/CSS effects; close/demo restores original pause/filter state; M/B/V/Space audio controls remain available');
 assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(output,'advanced-lab-test-results.json'),JSON.stringify({checks,measurements,benchmark,errors,logs},null,2));
 console.log('ALL LAB CHECKS PASSED');await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
