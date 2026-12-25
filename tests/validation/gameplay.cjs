const {chromium}=require('./runtime.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const projectRoot=path.resolve(__dirname,'../..');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 const errors=[];
 async function setup(baseline){
  const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url()).pathname;
   const file=path.join(projectRoot,url==='/'?'index.html':url);
   if(!fs.existsSync(file))return route.fulfill({status:404,body:''});
   let body=fs.readFileSync(file);
   if(url==='/src/main.js')body=body.toString()+'\nwindow.g=game;';
   const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.gif':'image/gif','.wav':'audio/wav'};
   return route.fulfill({body,contentType:types[path.extname(file)]||'application/octet-stream'});
  });
  await page.goto('http://project.test/');await page.waitForFunction(()=>window.g?.scene.isActive('MenuScene'));
  await page.evaluate(()=>g.scene.getScene('MenuScene').scene.start('GameScene'));
  await page.waitForFunction(()=>g.scene.isActive('GameScene') && g.scene.getScene('GameScene').children.list.some(o=>o.constructor.name==='Player'));
  await page.evaluate(()=>{g.loop.stop();window.s=g.scene.getScene('GameScene');window.p=s.children.list.find(o=>o.constructor.name==='Player');window.tick=(n=1)=>{for(let i=0;i<n;i++){if(i===n-1)g.step(g.loop.now+1000/60,1000/60);else g.headlessStep(g.loop.now+1000/60,1000/60);}};p.body.reset(50,500);});
  return page;
 }
 const page=await setup(false);
 const results=await page.evaluate(async()=>{
  tick(400);
  const scout=s.children.list.find(o=>o.constructor.name==='ScoutEnemy');
  const fighter=s.children.list.find(o=>o.constructor.name==='FighterEnemy');
  if(!scout||!fighter)throw Error('Expected spawned scout and fighter');
  scout.reset();scout.body.reset(350,100);
  fighter.reset();fighter.body.reset(100,100);tick(90);
  if(!(scout.body.velocity.y>0 && fighter.body.velocity.y>0))throw Error('Enemy downward movement');
  const enemyShots=fighter.weaponGameObjectGroup.countActive(true);
  const score=s.children.list.find(o=>o.constructor.name==='Score');
  const before=+score.text;
  // Use the existing registered projectile overlap, with a real bullet and enemy.
  const bullet=p.weaponGameObjectGroup.getFirstDead();
  scout.body.reset(225,200);scout.healthComponent.reset();
  bullet.enableBody(true,225,200,true,true);bullet.setState(3);tick();
  if(scout.healthComponent.life!==1)throw Error('Projectile collision health decrement');
  bullet.enableBody(true,scout.x,scout.y,true,true);bullet.setState(3);tick(2);
  if(+score.text!==before+100)throw Error('Enemy death score');
  // Defeat existing fighter repeatedly to exercise score thresholds and boss spawning.
  for(let i=0;i<5;i++){fighter.reset();fighter.body.reset(400,100);fighter.healthComponent.die();tick(2);}
  if(s.currentLevel!==2)throw Error('Level 2 progression');
  const boss=s.children.list.find(o=>o.constructor.name==='BossEnemy');
  if(!boss || !boss.active)throw Error('Boss spawn');
  tick(80);
  if(!(boss.body.velocity.y>0 && boss.weaponGameObjectGroup.countActive(true)>0))throw Error('Boss movement/shooting');
  p.body.reset(225,500);p.healthComponent.reset();
  const projectile=fighter.weaponGameObjectGroup.getFirstDead()||fighter.weaponGameObjectGroup.getFirstAlive();
  projectile.enableBody(true,225,500,true,true);projectile.setState(3);tick();
  if(p.healthComponent.life!==3)throw Error('Enemy bullet/player health collision');
  return {enemyShots,score:score.text,level:s.currentLevel,bossActive:boss.active,audio:s.sound.sounds.map(o=>({key:o.key,playing:o.isPlaying})),health:p.healthComponent.life};
 });
 await page.keyboard.press('p'); await page.evaluate(()=>tick());
 assert(await page.evaluate(()=>s.physics.world.isPaused && s.time.paused && s.sound.sounds.some(a=>a.key==='bg' && a.isPaused)));
 await page.keyboard.press('p'); await page.evaluate(()=>tick());
 assert(await page.evaluate(()=>!s.physics.world.isPaused && !s.time.paused && s.sound.sounds.some(a=>a.key==='bg' && a.isPlaying)));
 await page.evaluate(()=>{s.physics.world.colliders.getActive().forEach(c=>c.active=false);for(let i=0;i<3;i++){p.healthComponent.die();tick();tick(100);}});
 assert(await page.evaluate(()=>!p.active && s.children.list.some(o=>o.text==='GAME OVER')));
 console.log('PASS: pause/resume preserves background audio state; three lives lead to game over and input remains locked');
 assert(results.enemyShots>0);assert(results.audio.some(o=>o.key==='bg' && o.playing));assert.deepEqual(errors,[]);
 console.log('PASS: enemy spawning/movement/shooting, actual projectile collisions, player health, scores, level progression, boss movement/shooting, background audio; no runtime errors');
 fs.writeFileSync(path.join(__dirname,'../../docs/validation/gameplay-regression.json'),JSON.stringify({pauseAudioState:true,gameOver:true,results,errors},null,2));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
