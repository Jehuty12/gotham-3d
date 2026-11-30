import { PerspectiveCamera,Vector3 } from 'three';
import { CameraCollision } from './CameraCollision.js';

export class ThirdPersonCamera {
  constructor(anchor,world){this.anchor=anchor;this.camera=new PerspectiveCamera(anchor.fov,anchor.aspect,.08,anchor.far);this.collision=new CameraCollision(world);this.pivot=new Vector3();this.forward=new Vector3();this.right=new Vector3();this.desired=new Vector3();this.smoothed=new Vector3();this.target=new Vector3();this.lastAnchor=new Vector3(Infinity,0,0);this.distance=3.8;this.side=.4;this.mode='THIRD_PERSON_STANDARD';this.initialized=false;this.firstPersonDebug=false;this.wasDriving=false;this.wasCollision=false;this.wasClose=false;this.events={collisions:0,forcedClose:0,shoulderSwaps:0};}
  reset(){this.initialized=false;}
  swap(settings){settings.cameraSide=settings.cameraSide==='LEFT'?'RIGHT':'LEFT';this.events.shoulderSwaps++;return settings.cameraSide;}
  update(dt,player,game,settings){
    const logical=this.anchor,camera=this.camera,p=player.physics,driving=!!game.vehicles?.driving,motion=settings.cameraMotion??.3;
    camera.aspect=logical.aspect;camera.far=logical.far;this.collision.begin();
    if(driving||this.firstPersonDebug){camera.position.copy(logical.position);camera.quaternion.copy(logical.quaternion);camera.fov=logical.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();this.mode=driving?'VEHICLE':'FIRST_PERSON_DEBUG';this.wasDriving=driving;this.initialized=false;return;}
    const interior=!!p.world.domain,aim=(game.scanner?.duration??0)>0||(game.combat?.feedback??0)>0;
    this.mode=interior?'THIRD_PERSON_CLOSE':aim?'THIRD_PERSON_AIM':'THIRD_PERSON_STANDARD';
    logical.getWorldDirection(this.forward);this.right.crossVectors(this.forward,logical.up).normalize();if(this.right.lengthSq()<.01)this.right.set(1,0,0);
    this.pivot.copy(logical.position);this.pivot.y-=p.height;this.pivot.y+=Math.min(p.height-.12,settings.cameraHeight??1.5);
    const desiredDistance=interior?Math.min(1.9,settings.cameraDistance??3.8):aim?Math.min(2.8,settings.cameraDistance??3.8):(settings.cameraDistance??3.8)+motion*(game.traversal?.glide.active?1.3:game.vertical?.grapple.active ? .7 : 0);
    const desiredSide=(settings.cameraSide==='LEFT'?-1:1)*(aim ? .48 : .38);
    this.side+=(desiredSide-this.side)*(1-Math.exp(-10*Math.max(dt,.001)));
    this.desired.copy(this.pivot).addScaledVector(this.forward,-desiredDistance).addScaledVector(this.right,this.side);
    if(!interior&&motion>0&&game.traversal?.glide.active)this.desired.addScaledVector(p.velocity,.035*motion);
    const collisionEnabled=settings.cameraCollision!==false;
    const safe=collisionEnabled?this.collision.sweep(this.pivot,this.desired).clone():this.desired.clone();
    const snap=!this.initialized||this.wasDriving||this.lastAnchor.distanceToSquared(logical.position)>144;
    if(snap)this.smoothed.copy(safe);else this.smoothed.lerp(safe,1-Math.exp(-(this.collision.active?24:8)*dt));
    // Recheck the interpolated position: smoothing must never cut a corner through a wall.
    if(collisionEnabled)this.smoothed.copy(this.collision.sweep(this.pivot,this.smoothed));
    camera.position.copy(this.smoothed);this.target.copy(this.pivot).addScaledVector(this.forward,40);camera.lookAt(this.target);
    this.distance=camera.position.distanceTo(this.pivot);const closed=this.distance<Math.min(1.2,desiredDistance*.55);
    if(this.collision.active&&!this.wasCollision)this.events.collisions++;if(closed&&!this.wasClose)this.events.forcedClose++;
    this.wasCollision=this.collision.active;this.wasClose=closed;this.initialized=true;this.wasDriving=false;this.lastAnchor.copy(logical.position);
    const extra=game.vertical?.grapple.active?1.5:game.traversal?.glide.active?1:0;camera.fov=(settings.fov??72)+motion*extra;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  snapshot(){return {cameraMode:this.mode,cameraDistance:this.distance,cameraCollisionActive:this.collision.active,cameraShoulder:this.side<0?'LEFT':'RIGHT',cameraObstructionTests:this.collision.tests,cameraSweeps:this.collision.sweeps,cameraPosition:this.camera.position.toArray()};}
}
