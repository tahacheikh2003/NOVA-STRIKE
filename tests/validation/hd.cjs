const {chromium}=require('./runtime.cjs');
const fs = require('fs');
const assert = require('assert/strict');
const path = require('path');
const projectRoot = path.resolve(__dirname,'../..');
(async () => {
  const browser = await chromium.launch({headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
  const page = await browser.newPage({viewport:{width:900,height:720},acceptDownloads:true});
  const errors = [], logs = [], checks = [];
  checks.push=(...items)=>{console.log(...items);return Array.prototype.push.apply(checks,items);};
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => logs.push({type:msg.type(),text:msg.text()}));
  await page.route('**/*', async route => {
    const pathname = new URL(route.request().url()).pathname;
    const file = path.join(projectRoot,pathname==='/'?'index.html':pathname);
    if(!fs.existsSync(file)) return route.fulfill({status:404,body:''});
    const types={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.gif':'image/gif','.wav':'audio/wav'};
    let body=fs.readFileSync(file);
    if(pathname==='/src/main.js')body=body.toString()+'\nwindow.testGame = game;';
    await route.fulfill({body,contentType:types[path.extname(file)]||'application/octet-stream'});
  });
  await page.goto('http://127.0.0.1:8765');
  await page.waitForFunction(()=>window.testGame?.scene.isActive('MenuScene'));
  await page.evaluate(()=>window.testGame.scene.getScene('MenuScene').scene.start('GameScene'));
  await page.waitForFunction(()=>window.testGame.scene.isActive('GameScene') && window.testGame.scene.getScene('GameScene').children.list.some(o=>o.constructor.name==='Player' && o.active));
  await page.evaluate(()=>{
    window.g=window.testGame; window.s=g.scene.getScene('GameScene');
    window.p=s.children.list.find(o=>o.constructor.name==='Player');
    g.loop.stop();
    // Isolate movement assertions from randomly spawned enemy hits; regression.cjs tests real overlaps.
    g.step(g.loop.now+1000/60,1000/60);
    s.physics.world.colliders.getActive().forEach(c=>c.active=false);
    window.tick=(count=1)=>{for(let i=0;i<count;i++){if(i===count-1)g.step(g.loop.now+1000/60,1000/60);else g.headlessStep(g.loop.now+1000/60,1000/60);}};
    window.resetPlayer=()=>{p.body.reset(225,320);};
    window.state=()=>({x:p.x,y:p.y,vx:p.body.velocity.x,vy:p.body.velocity.y,speed:p.body.velocity.length(),appliedSpeed:p.body.speed});
  });
  const backgrounds=await page.evaluate(()=>s.children.list.filter(o=>o.texture?.key?.match(/^bg[123]$/)).map(o=>({key:o.texture.key,source:[o.texture.source[0].width,o.texture.source[0].height],frame:[o.frame.width,o.frame.height],display:[o.displayWidth,o.displayHeight],angle:o.angle,alpha:o.alpha,depth:o.depth,frames:o.anims.currentAnim.frames.length,fps:o.anims.currentAnim.frameRate,repeat:o.anims.currentAnim.repeat})));
  assert.equal(backgrounds.length,3);
  for(const bg of backgrounds){assert.deepEqual(bg.source,[5760,4050]);assert.deepEqual(bg.frame,[1920,1350]);assert.deepEqual(bg.display,[640,450]);assert.equal(bg.frames,9);assert.equal(bg.fps,8);assert.equal(bg.repeat,-1);assert.equal(bg.angle,90);assert.equal(bg.alpha,.7);}
  assert.deepEqual(await page.evaluate(()=>[g.canvas.width,g.canvas.height,g.config.renderType]),[1350,1920,1]);
  assert.deepEqual(await page.evaluate(()=>[s.scale.width,s.scale.height,s.physics.world.bounds.width,s.physics.world.bounds.height,s.cameras.main.width,s.cameras.main.height,s.cameras.main.zoom]),[450,640,450,640,450,640,1]);
  assert.deepEqual(await page.evaluate(()=>[p.list[2].width,p.list[2].height,p.body.width,p.body.height,p.list[2].frame.cutWidth,p.list[2].frame.source.resolution]),[48,48,24,24,192,4]);
  checks.push('HD canvas 1350x1920; Full HD backgrounds; unchanged 450x640 logical world, camera, player size and collision box');
  const move=async(keys,frames=20)=>{
    await page.evaluate(()=>resetPlayer());
    for(const key of keys) await page.keyboard.down(key);
    await page.evaluate(n=>tick(n),frames);
    const result=await page.evaluate(()=>state());
    for(const key of keys) await page.keyboard.up(key);
    return result;
  };
  const press=async key=>{await page.keyboard.down(key);await page.evaluate(()=>tick());await page.keyboard.up(key);await page.evaluate(()=>tick());};
  for(const [key,axis,sign] of [['ArrowLeft','x',-1],['ArrowRight','x',1],['ArrowUp','y',-1],['ArrowDown','y',1]]){
    const r=await move([key]); assert((r[axis]-(axis==='x'?225:320))*sign>0,JSON.stringify(r));
  }
  const straight=await move(['ArrowRight'],1), diagonal=await move(['ArrowRight','ArrowUp'],1);
  assert(Math.abs(straight.speed-diagonal.speed)<1e-8);
  for(const keys of [['ArrowRight','ArrowUp'],['ArrowRight','ArrowDown'],['ArrowLeft','ArrowUp'],['ArrowLeft','ArrowDown']]){
    const r=await move(keys,25); assert(r.appliedSpeed<=200.00001); assert(r.vx!==0 && r.vy!==0);
  }
  await page.evaluate(()=>tick(300));
  const stopped=await page.evaluate(()=>state());assert.equal(stopped.speed,0);
  checks.push('All four arrows and diagonals; equal straight/diagonal acceleration, combined speed <=200; release settles to zero');
  for(const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){
    const r=await move([key],230);
    assert(r.x>=12 && r.x<=438 && r.y>=12 && r.y<=628,JSON.stringify(r));
  }
  checks.push('All four physics world boundaries');
  await page.evaluate(()=>resetPlayer());
  await page.keyboard.down('Space'); await page.keyboard.down('ArrowUp');
  await page.evaluate(()=>tick(40));
  assert(await page.evaluate(()=>p.weaponGameObjectGroup.countActive(true)>0));
  await page.keyboard.up('Space');await page.keyboard.up('ArrowUp');
  checks.push('Space shooting while moving vertically');
  await press('p');
  assert(await page.evaluate(()=>s.physics.world.isPaused));
  const paused=await page.evaluate(()=>state()); await page.evaluate(()=>tick(10));
  assert.deepEqual(await page.evaluate(()=>[p.x,p.y]),[paused.x,paused.y]);
  await press('p'); assert.equal(await page.evaluate(()=>s.physics.world.isPaused),false);
  checks.push('P pause/resume');
  for(let i=0;i<4;i++)await press('x');
  for(let i=0;i<4;i++){
    await press('r');
    if(i<3)assert(await page.evaluate(channel=>{
      const pixels=g.canvas.getContext('2d').getImageData(0,0,g.canvas.width,g.canvas.height).data;
      for(let n=0;n<pixels.length;n+=4)for(let c=0;c<3;c++)if(c!==channel && pixels[n+c]!==0)return false;
      return true;
    },i));
  }
  for(const filter of ['grayscale(100%)','invert(100%)','none']){await press('c');assert.equal(await page.evaluate(()=>g.canvas.style.filter),filter);}
  await press('q');
  await page.waitForTimeout(300);
  const downloads=[];page.on('download',d=>downloads.push(d));
  await press('j');await page.waitForTimeout(300);
  assert.equal(downloads.length,4);
  for(const download of downloads){
    const chunks=[];for await(const chunk of await download.createReadStream())chunks.push(chunk);
    const dimensions=await page.evaluate(async bytes=>{const image=await createImageBitmap(new Blob([new Uint8Array(bytes)]));const size=[image.width,image.height];image.close();return size;},Array.from(Buffer.concat(chunks)));
    assert.deepEqual(dimensions,[1350,1920]);
  }
  assert(logs.some(x=>x.text.includes('Resolution Factor:')));
  assert(logs.some(x=>x.text.includes('RGB Mode:')));
  assert(logs.filter(x=>x.type==='table').length>=2);
  checks.push('X/R full mode cycles, C filters, Q analysis table, J four image exports');
  await page.evaluate(()=>{resetPlayer();p.body.setVelocity(100,-100);p.healthComponent.die();tick();});
  assert.deepEqual(await page.evaluate(()=>[p.active,p.body.velocity.x,p.body.velocity.y]),[false,0,0]);
  const hidden=await page.evaluate(()=>[p.x,p.y]);
  await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowRight');await page.evaluate(()=>tick(10));
  assert.deepEqual(await page.evaluate(()=>[p.x,p.y]),hidden);
  await page.keyboard.up('ArrowUp');await page.keyboard.up('ArrowRight');
  await page.evaluate(()=>tick(95));
  assert(await page.evaluate(()=>p.active && !p.healthComponent.isDead && p.body.velocity.length()===0 && p.x===225 && p.y===608));
  checks.push('Death/input locking freezes both axes; timed respawn resets position and velocity');
  await page.setViewportSize({width:1280,height:1080});await page.waitForTimeout(150);
  assert.deepEqual(await page.evaluate(()=>[g.canvas.width,g.canvas.height,s.scale.width,s.scale.height]),[1350,1920,450,640]);
  assert.deepEqual(await page.evaluate(()=>[s.cameras.main.matrix.a,s.cameras.main.matrix.d]),[1,1]);
  checks.push('Window resize retains HD backing pixels and logical world; camera matrix restored; all four J exports are 1350x1920; RGB processing verified across every pixel');
  await page.evaluate(()=>{resetPlayer();tick();});
  await page.screenshot({path:path.join(__dirname,'../../docs/screenshots/gameplay.png')});
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'../../docs/validation/game-and-image-tests.json'),JSON.stringify({checks,backgrounds,errors,logs},null,2));
  console.log(JSON.stringify({checks,errors},null,2));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
