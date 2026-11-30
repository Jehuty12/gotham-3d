import { Mesh,CircleGeometry,MeshBasicMaterial,DoubleSide,Vector3 } from 'three';
import { floorBelow } from '../utils/spatialQueries.js';

export function facingAngle(previous,velocity,dt,aim=null){const target=aim??(velocity.x*velocity.x+velocity.z*velocity.z>.01?Math.atan2(velocity.x,velocity.z):previous);const delta=Math.atan2(Math.sin(target-previous),Math.cos(target-previous));return previous+delta*(1-Math.exp(-12*dt));}
export class PlayerCharacter {
  constructor(living,player,factory){Object.assign(this,{living,player,factory});this.actor=factory.create('PLAYER','player');living.scene.add(this.actor.model.root);const forward=new Vector3();living.camera.getWorldDirection(forward);this.facing=Math.atan2(forward.x,forward.z);this.speed=0;this.hit=0;this.attack=0;this.takedown=0;this.transitionTime=0;this.wasDriving=false;this.previous=new Vector3(Infinity,0,0);this.previousDomain=null;
    this.shadow=new Mesh(new CircleGeometry(.42,20),new MeshBasicMaterial({color:'#000000',transparent:true,opacity:.27,depthWrite:false,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));this.shadow.rotation.x=-Math.PI/2;this.shadow.renderOrder=1;living.scene.add(this.shadow);
    this.cleanups=[];const observe=(object,key,after)=>{const old=object[key];object[key]=(...args)=>{const result=old.apply(object,args);after(result);return result;};this.cleanups.push(()=>{object[key]=old;});};
    const g=living.gameplay;observe(g.combat,'attack',ok=>{if(ok)this.attack=.32;});observe(g.combat,'takedown',ok=>{if(ok)this.takedown=.42;});observe(g.health,'damage',ok=>{if(ok)this.hit=.2;});
  }
  update(dt,view){const l=this.living,g=l.gameplay,p=this.player.physics,actor=this.actor,model=actor.model,position=l.camera.position,driving=g.vehicles.driving;
    if(driving!==this.wasDriving){this.vehicleTransition=driving?'ENTER_VEHICLE':'EXIT_VEHICLE';this.transitionTime=.25;this.wasDriving=driving;}
    this.transitionTime=Math.max(0,this.transitionTime-dt);this.hit=Math.max(0,this.hit-dt);this.attack=Math.max(0,this.attack-dt);this.takedown=Math.max(0,this.takedown-dt);
    const direction=p.velocity.clone();if(l.vertical.grapple.active)direction.copy(l.vertical.grapple.velocity);this.speed=Math.hypot(p.velocity.x,p.velocity.z);
    let aim=null;if(g.combat.feedback>0||g.scanner.duration>0){const forward=new Vector3();l.camera.getWorldDirection(forward);aim=Math.atan2(forward.x,forward.z);}
    this.facing=facingAngle(this.facing,direction,dt,aim);
    model.root.position.copy(position);model.root.position.y-=p.height;model.root.rotation.y=this.facing;model.detail('NEAR');
    const state={speed:p.carried?0:this.speed,grounded:p.grounded||!!p.carried,vy:p.vy,crouching:p.crouching,grappling:l.vertical.grapple.active,gliding:g.traversal.glide.active,dodging:g.traversal.dodgeTime>0,ladder:p.motion?.state==='climbing'||p.state==='ladder',climbing:!!p.motion||Math.abs(p.mantleOffset)>.05,attack:this.attack>0,hit:this.hit>0,takedown:this.takedown>0,vehicleTransition:this.transitionTime>0?this.vehicleTransition:null,disabled:g.health.dead};
    actor.animator.update(dt,state);const full=this.factory.assetFor(actor,true);if(full)actor.fullAnimator.update(dt,state);
    // The seated body is hidden immediately; no teleporting standing model beside a car.
    model.root.visible=!driving&&!view.firstPersonDebug&&!full;if(actor.full)actor.full.root.visible=!driving&&!view.firstPersonDebug;
    if(view.distance<.65&&!driving){for(const part of model.parts)if(['face','hair','nose','ear','eye','neck'].includes(part.name))part.visible=false;}
    const feet=model.root.position,probe=feet.clone();probe.y+=.2;const floor=floorBelow(p.world,probe),height=feet.y-floor;
    this.shadow.visible=!driving&&!view.firstPersonDebug&&Number.isFinite(floor)&&height<12;this.shadow.position.set(feet.x,(Number.isFinite(floor)?floor:feet.y)+.018,feet.z);this.shadow.scale.setScalar(Math.min(1.65,1+Math.max(0,height)*.08));this.shadow.material.opacity=Math.max(.04,.26-height*.018);
    actor.visible=model.root.visible||!!actor.full?.root.visible;
  }
  snapshot(){const a=this.actor,animator=a.full?.root.visible?a.fullAnimator:a.animator;return {characterModel:a.full?.root.visible?'LOCAL_GLB':'PROCEDURAL_HUMANOID',characterAnimation:animator.state,characterClip:animator.clip,characterLOD:'NEAR',characterGrounded:this.player.physics.grounded,characterSpeed:this.speed,characterFacing:this.facing,characterVisible:a.visible,characterAnimationErrors:animator.errors};}
  dispose(){for(const cleanup of this.cleanups.reverse())cleanup();this.shadow.removeFromParent();this.shadow.geometry.dispose();this.shadow.material.dispose();this.factory.release(this.actor);}
}
