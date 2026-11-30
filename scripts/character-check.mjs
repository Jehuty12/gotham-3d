import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { characterFixture } from './character-fixture.mjs';

const f=characterFixture(),l=f.living,p=f.player.physics,t=f.third,states=[];
function check(expected){t.update(.02);const s=t.snapshot();assert.equal(s.characterAnimation,expected);assert.equal(s.characterAnimationErrors,0);states.push({state:expected,visible:s.characterVisible,model:s.characterModel});}
try{
  await t.preload();assert.equal(t.factory.cache.entries.size,0,'No GLB is supplied in this repository');
  p.grounded=true;t.update(.2);t.update(.2);check('IDLE');p.velocity.set(1,0,0);check('WALK');p.velocity.set(4,0,0);check('JOG');p.velocity.set(8,0,0);check('SPRINT');p.velocity.set(0,0,0);
  p.grounded=false;p.vy=6;check('JUMP_START');t.update(.2);p.vy=-3;check('AIRBORNE');p.grounded=true;check('LAND');t.update(.2);t.update(.2);
  p.crouching=true;check('CROUCH');p.crouching=false;l.gameplay.traversal.dodgeTime=.2;check('DODGE');l.gameplay.traversal.dodgeTime=0;
  l.vertical.grapple.active=true;check('GRAPPLE_START');t.update(.2);check('GRAPPLE_PULL');l.vertical.grapple.active=false;check('GRAPPLE_RELEASE');l.gameplay.traversal.glide.active=true;check('GLIDE');l.gameplay.traversal.glide.active=false;t.update(.2);t.update(.2);
  t.character.attack=.3;check('ATTACK_LIGHT');t.character.attack=0;t.character.hit=.2;check('HIT_REACT');t.character.hit=0;t.character.takedown=.3;check('TAKEDOWN');t.character.takedown=0;
  l.gameplay.vehicles.driving=true;check('ENTER_VEHICLE');assert.equal(t.character.actor.visible,false);l.gameplay.vehicles.driving=false;check('EXIT_VEHICLE');assert.equal(t.character.actor.visible,true);
  const initial=t.factory.actors.size;for(let i=0;i<50;i++){l.pedestrians.update(.1,l.camera.position);t.update(.1);}assert.equal(t.factory.actors.size,initial);assert.equal(t.snapshot().characterMixers,0);assert.equal(t.snapshot().characterSkeletons,0);
  await mkdir('artifacts',{recursive:true});await writeFile('artifacts/character-check.json',JSON.stringify({date:new Date().toISOString(),checks:'passed',assets:'No GLB present; articulated procedural humanoids',states,snapshot:t.snapshot(),poolCycles:50},null,2));console.log(`Character PASS: ${states.length} states, fallback, vehicle visibility, bounded pool`);
}finally{f.dispose();}
