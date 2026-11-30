import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

export async function checkCharacters({send,evaluate,stats,pause,click,key,press,screenshot,production,target}){
  await send('Page.navigate',{url:target});await pause(3500);
  await click('#playtest-start');if(await evaluate("!document.querySelector('#new-game-confirm').hidden"))await click('#confirm-new');await pause(1300);
  let s=await stats();assert.equal(s.gameMode,'VIGILANTE');assert.equal(s.contentMission,'story-1');assert.equal(s.characterVisible,true);assert.equal(s.cameraMode,'THIRD_PERSON_STANDARD');
  assert.equal(s.characterModel,'PROCEDURAL_HUMANOID');assert.equal(s.characterMixers,0);
  const states=[];const sample=async name=>{const s=await stats();assert.equal(s.characterAnimationErrors,0);states.push({name,...s});return s;};
  await key('KeyW','w',87,true);await pause(500);assert.ok((await sample('walk')).characterSpeed>1);await key('KeyW','w',87,false);
  await key('ShiftLeft','Shift',16,true);await key('KeyW','w',87,true);await pause(450);assert.equal((await sample('sprint')).characterAnimation,'SPRINT');await key('KeyW','w',87,false);await key('ShiftLeft','Shift',16,false);
  await key('Space',' ',32,true);await pause(350);assert.equal((await sample('jump')).characterGrounded,false);await key('Space',' ',32,false);await pause(1100);
  await key('ControlLeft','Control',17,true);await pause(400);assert.equal((await sample('crouch')).characterAnimation,'CROUCH');await key('ControlLeft','Control',17,false);await pause(300);
  const before=(await stats()).heading;await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:650,y:390,button:'none'});await pause(350);assert.notEqual((await sample('mouse-orbit')).heading,before);
  await press('KeyC','c',67);await pause(500);assert.equal((await sample('left-shoulder')).cameraShoulder,'LEFT');await press('KeyC','c',67);
  if(!production){
    await evaluate(`(async()=>{const url=performance.getEntriesByType('resource').find(e=>e.name.includes('/src/systems/LivingCity.js')).name;const {LivingCity}=await import(url),old=LivingCity.prototype.update;LivingCity.prototype.update=function(dt){globalThis.__characters=this;return old.call(this,dt);};})()`);await pause(100);
    // Execute real physics updates at a deterministic rooftop anchor.
    const traversal=await evaluate(`(()=>{const l=__characters,c=l.content,p=l.vertical.player.physics,g=l.vertical.grapple,t=l.thirdPerson;c.teleport(c.locations.point('relay'));const target=g.points.find(a=>a.compatible&&a.position.x===104.5&&Math.abs(a.position.z+160.432)<.1);g.step(.3);l.camera.lookAt(target.position);g.update(0);const engaged=g.use();t.update(.03);const start=t.character.actor.animator.state;let pull=false;for(let i=0;i<480&&g.active;i++){p.step(1/120,p.velocity.clone().set(0,0,0),{jump:false,crouch:false});t.update(1/120);pull||=t.character.actor.animator.state==='GRAPPLE_PULL';}g.cancel();p.grounded=false;p.vy=-2;let gliding=false;for(let i=0;i<60;i++){p.step(1/120,p.velocity.clone().set(0,0,8),{jump:true,crouch:false});t.update(1/120);gliding||=t.character.actor.animator.state==='GLIDE';}return {engaged,start,pull,gliding};})()`);
    assert.deepEqual(traversal,{engaged:true,start:'GRAPPLE_START',pull:true,gliding:true});states.push({name:'runtime-grapple-glide',...traversal});
    const combat=await evaluate(`(()=>{const l=__characters,c=l.content,g=l.gameplay,p=l.vertical.player.physics,t=l.thirdPerson;c.reset();c.start('story-1');while(c.objective.kind!=='defeat')c.advance();c.teleport(c.objective);c.prepareStage();const e=g.enemies.enemies.find(e=>e.eventId===c.encounter.id),eye=e.position.clone().add({x:0,y:1.2,z:0});p.teleport(eye.clone().add({x:0,y:0,z:1.2}));g.combat.update(.5);const hit=g.combat.attack([e],l.camera.position,eye.sub(l.camera.position).normalize());t.update(.02);const state=t.character.actor.animator.state;c.reset();return {hit,state};})()`);assert.equal(combat.hit,true);assert.equal(combat.state,'ATTACK_LIGHT');states.push({name:'runtime-combat',...combat});
    await evaluate(`(()=>{const l=__characters;l.gameplay.pursuit.clear();l.gameplay.enemies.clear();l.vertical.interiors.enter(l.vertical.specs[0].id);})()`);await pause(400);assert.equal((await sample('interior')).cameraMode,'THIRD_PERSON_CLOSE');
    await evaluate(`(()=>{const l=__characters;l.vertical.interiors.exit();const v=l.gameplay.vehicles;l.vertical.player.physics.teleport(v.vehicle.position.clone().add({x:2.4,y:1.75,z:0}));l.vertical.player.physics.grounded=true;v.enter();})()`);await pause(400);s=await sample('vehicle');assert.equal(s.cameraMode,'VEHICLE');assert.equal(s.characterVisible,false);
    await evaluate('__characters.gameplay.vehicles.exit()');await pause(500);assert.equal((await sample('vehicle-exit')).characterVisible,true);
  }
  await press('F3','F3',114);await pause(350);assert.match(await evaluate("document.querySelector('#debug-panel').textContent"),/CHARACTER/);assert.match(await evaluate("document.querySelector('#debug-panel').textContent"),/CAMERA/);await screenshot(`characters-${production?'production':'development'}`);
  const report=await evaluate("(()=>{const r=JSON.parse(localStorage.getItem('gotham-playtest-v1'));return {version:r.logVersion,cameraMode:r.session.cameraMode};})()");assert.equal(report.version,2);assert.equal(report.cameraMode,'THIRD_PERSON');
  await writeFile(`artifacts/characters-browser-${production?'production':'development'}.json`,JSON.stringify({date:new Date().toISOString(),checks:'passed',states,telemetry:report,production,limitations:production?'Native input character checks; detailed grapple/combat fixtures run in development, vehicle and interior also covered by historical browser checks.':null},null,2));
  console.log('Characters browser PASS',production?'production':'development');
}
