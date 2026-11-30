import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.js';
import { PlayerCharacter } from './PlayerCharacter.js';
import { CharacterFactory } from '../characters/CharacterFactory.js';
import { matches } from '../input/InputBindings.js';

// Presentation adapter. PlayerController and PlayerPhysics continue to own simulation.
export class ThirdPersonController {
  constructor(living,player){Object.assign(this,{living,player});this.factory=new CharacterFactory(living.scene,living.city.seed);this.factory.attach(living);this.view=new ThirdPersonCamera(living.camera,living.city.collisionWorld);this.character=new PlayerCharacter(living,player,this.factory);living.renderCamera=this.view.camera;this.oldAction=player.onAction;player.onAction=code=>{if(matches(code,'CAMERA_SHOULDER_SWAP')&&!living.gameplay.vehicles.driving){this.view.swap(living.runtime.options.settings);const input=globalThis.document?.querySelector('#option-cameraSide');if(input)input.value=living.runtime.options.settings.cameraSide;living.runtime.save.request('camera-side');return;}this.oldAction?.(code);};this.idle=0;}
  async preload(){await this.factory.preload();}
  update(dt){const l=this.living,settings=l.runtime.options.settings,p=this.player.physics;
    // Optional gentle recenter only during locomotion, after the mouse has rested.
    const yaw=l.camera.rotation.y;if(this.lastYaw!==undefined&&Math.abs(yaw-this.lastYaw)>.002)this.idle=0;else this.idle+=dt;
    if(settings.cameraAutoCenter&&settings.cameraMotion>0&&this.idle>1.5&&p.velocity.length()>1&&!l.gameplay.vehicles.driving){const target=Math.atan2(-p.velocity.x,-p.velocity.z),delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));l.camera.rotation.y+=delta*(1-Math.exp(-1.6*dt));}this.lastYaw=l.camera.rotation.y;
    this.view.update(dt,this.player,l.gameplay,settings);this.character.update(dt,this.view);this.factory.update(dt);
    const t=l.runtime.telemetry,e=this.view.events;
    if(t?.enabled){const fresh=this.telemetrySession!==t.report.session.id,old=this.telemetryEvents??e;
      if(!fresh)for(const [key,field] of [['collisions','collisionEvents'],['forcedClose','forcedCloseEvents'],['shoulderSwaps','shoulderSwaps']])if(e[key]>old[key])t.count('camera',field,e[key]-old[key]);
      if(fresh){this.telemetrySession=t.report.session.id;if(!this.character.actor.full)t.count('character','fallbackModelUsed');}
      const errors=[...this.factory.actors].reduce((sum,a)=>sum+a.animator.errors+(a.fullAnimator?.errors??0),0);if(!fresh&&errors>(this.lastErrors??0))t.count('character','animationStateErrors',errors-this.lastErrors);this.lastErrors=errors;
      t.report.session.cameraMode=this.view.firstPersonDebug?'FIRST_PERSON_DEBUG':'THIRD_PERSON';
    }else this.telemetrySession=null;
    this.telemetryEvents={...e};
  }
  snapshot(){return {...this.view.snapshot(),...this.character.snapshot(),...this.factory.snapshot()};}
  dispose(){this.character.dispose();this.factory.dispose();this.player.onAction=this.oldAction;this.living.renderCamera=null;}
}
