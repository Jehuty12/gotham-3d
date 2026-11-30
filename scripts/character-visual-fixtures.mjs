// Browser-side deterministic visual poses, not a replacement for runtime/input tests.
export const characterViews=[
  {name:'v11-player-idle',pose:'idle'},
  {name:'v11-player-sprint',pose:'sprint'},
  {name:'v11-rooftop',pose:'roof'},
  {name:'v11-grappling',pose:'grapple'},
  {name:'v11-gliding',pose:'glide'},
  {name:'v11-combat',pose:'combat'},
  {name:'v11-interior',pose:'interior'},
  {name:'v11-nightrider',pose:'vehicle'},
  {name:'v11-civilians',pose:'civilian'},
  {name:'v11-enemies',pose:'enemy'},
];
export function characterPose(l,pose){
  const p=l.vertical.player.physics,t=l.thirdPerson,g=l.gameplay;
  l.runtime.state.pause();l.gameplay.setMode('VIGILANTE');l.runtime.options.settings.cameraDistance=3.8;
  p.teleport(l.camera.position.clone().set(0,1.75,54));p.grounded=true;p.vy=0;p.velocity.set(0,0,0);l.camera.rotation.set(0,0,0,'YXZ');t.character.facing=Math.PI;
  if(['roof','grapple','glide'].includes(pose)){l.content.teleport(l.content.locations.point('relay'));p.grounded=pose==='roof';p.vy=pose==='roof'?0:-3;l.camera.rotation.set(-.15,.4,0,'YXZ');}
  if(pose==='sprint')p.velocity.set(0,0,-9);
  if(pose==='grapple'){l.vertical.grapple.active=true;l.vertical.grapple.velocity.set(2,5,-8);}
  if(pose==='glide'){g.traversal.glide.active=true;p.velocity.set(0,0,-10);}
  if(['combat','enemy'].includes(pose)){
    l.content.start('story-1');while(l.content.objective.kind!=='defeat')l.content.advance();l.content.teleport(l.content.objective);l.content.prepareStage();
    const e=g.enemies.enemies.find(e=>e.eventId===l.content.encounter.id);p.teleport(e.position.clone().add({x:0,y:1.75,z:3}));p.grounded=true;l.camera.lookAt(e.position.clone().add({x:0,y:1.5,z:0}));if(pose==='combat')t.character.attack=10;
  }
  if(pose==='interior'){l.vertical.interiors.enter(l.vertical.specs[0].id);p.grounded=true;}
  if(pose==='vehicle'){p.teleport(g.vehicles.vehicle.position.clone().add({x:2.4,y:1.75,z:0}));p.grounded=true;g.vehicles.enter();g.vehicles.update(.016);}
  if(pose==='civilian'){
    l.pedestrians.update(0,l.camera.position);const n=l.pedestrians.people.find(a=>a.path&&a.position.distanceTo(l.camera.position)<70);
    if(n){p.teleport(n.position.clone().add({x:Math.sin(n.yaw)*3,y:1.55,z:Math.cos(n.yaw)*3}));p.grounded=true;l.camera.lookAt(n.position.clone().add({x:0,y:1,z:0}));}
  }
  // Two explicit debug portraits expose NPC faces; all player views stay third person.
  if(pose==='civilian'||pose==='enemy')t.view.firstPersonDebug=true;
  l.runtime.streaming.ensureAt(l.camera.position);t.view.reset();for(let i=0;i<18;i++)t.update(1/60);
  return t.snapshot();
}
