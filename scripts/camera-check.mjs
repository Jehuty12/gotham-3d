import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import { characterFixture } from './character-fixture.mjs';

const f=characterFixture(),l=f.living,p=f.player.physics,view=f.third.view,results=[];
function orbit(name){
  view.reset();const anchor=l.camera.position.clone();let min=Infinity,max=0,obstructed=0,tests=0;
  for(let i=0;i<72;i++){
    l.camera.rotation.set(Math.sin(i*.17)*.65,i*Math.PI/36,0,'YXZ');
    f.third.update(1/30);
    assert.ok(!view.collision.contains(view.camera.position),`${name}: camera intersects collider at ${i}`);
    assert.ok(view.distance>.08,`${name}: unexpected zero camera distance`);
    assert.deepEqual(l.camera.position,anchor,'Visual camera must not move physics anchor');
    min=Math.min(min,view.distance);max=Math.max(max,view.distance);tests=Math.max(tests,view.collision.tests);obstructed+=Number(view.collision.active);
  }
  results.push({name,samples:72,min,max,obstructed,tests,mode:view.mode});
}
try{
  for(const [name,pos] of [['street',[0,1.75,54]],['alley',[-128,1.75,-134]],['industrial',[-128,1.75,129]],['docks',[192,1.75,192]]]){p.teleport(new Vector3(...pos));l.runtime.streaming.ensureAt(l.camera.position);orbit(name);}
  for(const spec of l.vertical.specs){l.vertical.interiors.enter(spec.id);orbit(`interior-${spec.id}`);l.vertical.interiors.exit();}
  l.vertical.underground.enter();for(const zone of l.vertical.underground.zones){p.teleport(new Vector3(zone.x,-8+p.height,zone.z));orbit(`underground-${zone.name}`);}l.vertical.underground.exit();
  for(const id of ['relay','court','meridian','crane']){const loc=f.content.locations.get(id);f.content.teleport({domain:'exterior',position:loc.roof??loc.position});orbit(`roof-${id}`);}
  p.teleport(new Vector3(0,45,54));l.vertical.grapple.active=true;orbit('grapple');l.vertical.grapple.active=false;l.gameplay.traversal.glide.active=true;orbit('glide');l.gameplay.traversal.glide.active=false;
  l.gameplay.vehicles.driving=true;f.third.update(.1);assert.equal(view.mode,'VEHICLE');assert.deepEqual(view.camera.position,l.camera.position);l.gameplay.vehicles.driving=false;f.third.update(.1);assert.equal(view.mode,'THIRD_PERSON_STANDARD');
  await mkdir('artifacts',{recursive:true});await writeFile('artifacts/camera-check.json',JSON.stringify({date:new Date().toISOString(),checks:'passed',results,vehicle:'PASS',limitations:'Collider sphere sweeps and deterministic camera orbit fixtures; visual comfort still requires human playtesting.'},null,2));
  console.log(`Camera PASS: ${results.length} fixtures / ${results.length*72} orbits, vehicle handoff`);
}finally{f.dispose();}
