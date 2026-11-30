import { GAME_VERSION } from '../config/version.js';

// Passive instrumentation. Original return values, exceptions and game rules stay intact.
export class PlaytestObserver {
  constructor(runtime) {
    this.runtime=runtime;this.telemetry=runtime.telemetry;this.cleanups=[];this.suspended=0;
    const l=runtime.living,g=l.gameplay,c=l.content,p=runtime.player.physics,t=this.telemetry;
    this.hook(runtime.persistence,'reset',(run)=>this.suspend(run));
    this.hook(runtime.persistence,'restore',(run)=>this.suspend(run));
    this.hook(p,'teleport',run=>{this.previous=null;this.fallTop=null;return run();});
    this.hook(c,'start',(run,args)=>{const ok=run();if(ok)t.missionStart(args[0]);return ok;});
    this.hook(c,'advance',run=>{const m=c.active,id=m?.definition.id,index=m?.index;const ok=run();if(ok){if(m.state==='COMPLETED')t.missionEnd(id,true);else if(m.index!==index)t.record('checkpoint',{mission:id,checkpoint:m.checkpoint});}return ok;});
    this.hook(c,'abandon',run=>{const id=c.active?.definition.id,ok=run();if(ok)t.missionEnd(id,false);return ok;});
    this.hook(c,'fail',run=>{this.failing=true;try{const ok=run();if(ok)t.record('mission-failure');return ok;}finally{this.failing=false;}});
    this.hook(c,'restart',(run,args)=>{const ok=run();if(ok&&!this.failing)t.retry(args[0]===true);this.previous=null;return ok;});
    this.hook(c,'fastTravel',run=>{const ok=run();if(ok){t.count('player','fastTravels');t.record('fast-travel');}return ok;});
    this.hook(g.health,'damage',run=>{const hp=g.health.hp,dead=g.health.dead,ok=run();if(ok){t.count('combat','damageReceived',hp-g.health.hp);t.combat();if(!dead&&g.health.dead)t.death();}return ok;});
    this.hook(g.health,'update',run=>{const dead=g.health.dead,result=run();if(dead&&!g.health.dead){t.count('player','respawns');t.record('respawn');}return result;});
    for(const key of ['attack','takedown'])this.hook(g.combat,key,(run,args)=>{const enemies=key==='attack'?args[0]:[args[0]],alive=enemies.filter(e=>e&&e.state!=='DISABLED');const ok=run();if(ok){t.combat();if(key==='takedown')t.count('combat','takedowns');t.count('combat','neutralized',alive.filter(e=>e.state==='DISABLED').length);}return ok;});
    this.hook(g.vehicles,'recover',(run,args)=>{const ok=run();if(ok){t.recovery(args[0]===true);this.previous=null;}return ok;});
    this.hook(g.vehicles,'enter',run=>{const ok=run();if(ok){t.marker('firstVehicle');t.record('vehicle-enter');this.previous=null;}return ok;});
    this.hook(g.vehicles,'exit',run=>{const ok=run();if(ok)this.previous=null;return ok;});
    this.hook(l.vertical.grapple,'use',run=>{const was=l.vertical.grapple.active,ok=run();if(ok){if(was){t.count('traversal','grappleCancels');t.record('grapple-cancel');}else if(l.vertical.grapple.active){t.count('player','grapples');t.marker('firstGrapple');t.record('grapple');}}return ok;});
    this.hook(g,'action',(run,args)=>{const was=l.vertical.grapple.active,result=run();if(args[0]==='Space'&&was&&!l.vertical.grapple.active){t.count('traversal','grappleCancels');t.record('grapple-cancel');}return result;});
  }
  hook(object,key,observe){const original=object[key],self=this;object[key]=function(...args){const run=()=>original.apply(this,args);return self.suspended||!self.telemetry.enabled?run():observe(run,args);};this.cleanups.push(()=>{object[key]=original;});}
  suspend(run){this.suspended++;try{return run();}finally{this.suspended--;this.previous=null;this.fallTop=null;}}
  sample(dt,elapsed) {
    const r=this.runtime,l=r.living,g=l.gameplay,c=l.content,t=this.telemetry;
    const enabled=r.options.settings.playtestTelemetry==='ON'&&r.state.started;
    if(enabled!==t.enabled){t.setEnabled(enabled,l.performance.requestedLevel??l.performance.level,g.mode);this.previous=null;this.wasGliding=false;}
    if(!enabled||r.state.state==='MENU')return;
    if(this.sessionId!==t.report.session.id){this.sessionId=t.report.session.id;this.previous=null;this.fallTop=null;this.wasGliding=false;}
    const completed=[...c.completed].filter(id=>id.startsWith('story-')).length;
    // A save can resume a mission without calling start(). Do not invent a new attempt.
    t.report.activeMission=c.enabled?c.active?.definition.id??null:null;
    t.tick(dt,elapsed,{quality:l.performance.requestedLevel??l.performance.level,mode:g.mode,completed});
    if(c.active?.definition.kind==='story')t.report.session.storyReached=Math.max(t.report.session.storyReached,Number(c.active.definition.id.slice(6)));
    if(dt<=0){this.previous=null;return;}
    const driving=g.vehicles.driving,p=driving?g.vehicles.vehicle.position:l.camera.position,domain=c.domain;
    if(this.previous&&this.previous.driving===driving&&this.previous.domain===domain){const d=Math.hypot(p.x-this.previous.x,p.y-this.previous.y,p.z-this.previous.z);if(d<dt*100+1)t.count('player',driving?'vehicleDistance':'footDistance',d);}
    this.previous={x:p.x,y:p.y,z:p.z,domain,driving};
    const glide=g.traversal.glide.active;if(glide&&!this.wasGliding){t.count('player','glides');t.record('glide');}if(this.wasGliding&&!glide&&!r.player.physics.grounded){t.count('traversal','glideCancels');t.record('glide-cancel');}this.wasGliding=glide;
    const physics=r.player.physics;
    if(!driving&&!physics.grounded)this.fallTop=Math.max(this.fallTop??p.y,p.y);
    else{if(!driving&&this.fallTop!==null&&this.fallTop-p.y>=8){t.count('traversal','largeFalls');if((this.previousVy??0)<-16)t.count('traversal','badLandings');t.record('large-fall',{value:this.fallTop-p.y});}this.fallTop=null;}this.previousVy=physics.vy;
  }
  context(){const r=this.runtime,l=r.living,g=l.gameplay,p=r.player.physics,v=g.vehicles,s=r.diagnostics.snapshot();return {version:GAME_VERSION,position:l.camera.position.toArray(),camera:[(l.renderCamera??l.camera).rotation.x,(l.renderCamera??l.camera).rotation.y,(l.renderCamera??l.camera).rotation.z],cameraPosition:(l.renderCamera??l.camera).position.toArray(),cameraMode:l.thirdPerson?.view.mode,mission:l.content.active?.definition.id,checkpoint:l.content.active?.checkpoint,district:l.city.districtAt(l.camera.position.x,l.camera.position.z).name,mode:g.mode,fps:s.averageFPS??l.performance.fps,drawCalls:l.renderer.info.render.calls,runtime:r.state.state,domain:l.content.domain,player:{state:p.state,health:g.health.hp,dead:g.health.dead,grounded:p.grounded},vehicle:{state:v.vehicle.state,driving:v.driving,position:v.vehicle.position.toArray(),integrity:v.vehicle.integrity,speed:v.vehicle.speed,stuck:v.stuck}};}
  dispose(){for(const cleanup of this.cleanups.reverse())cleanup();this.telemetry.flush();}
}
