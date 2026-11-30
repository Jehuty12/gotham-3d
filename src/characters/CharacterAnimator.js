import { AnimationMixer,LoopOnce,LoopRepeat } from 'three';
export const CHARACTER_STATES=Object.freeze(['IDLE','WALK','JOG','SPRINT','CROUCH','JUMP_START','AIRBORNE','LAND','DODGE','CLIMB','LADDER','GRAPPLE','GRAPPLE_START','GRAPPLE_PULL','GRAPPLE_RELEASE','GLIDE','ATTACK','ATTACK_LIGHT','HIT','HIT_REACT','TAKEDOWN','ENTER_VEHICLE','EXIT_VEHICLE','DOWN']);
export const locomotionState=speed=>speed<.08?'IDLE':speed<2?'WALK':speed<5?'JOG':'SPRINT';
const clipKey=name=>name.toUpperCase().replace(/[^A-Z0-9]/g,'');
const aliases={JOG:['RUN'],SPRINT:['RUN'],AIRBORNE:['FALL','JUMP'],JUMP_START:['JUMP'],GRAPPLE_START:['GRAPPLE'],GRAPPLE_PULL:['GRAPPLE'],GRAPPLE_RELEASE:['JUMP'],ATTACK_LIGHT:['ATTACK'],HIT_REACT:['HIT'],DOWN:['DEATH'],CROUCH:['CROUCHIDLE'],LADDER:['CLIMB']};
export class CharacterAnimator {
  constructor(model,clips=[]){this.model=model;this.state='IDLE';this.time=0;this.phase=0;this.stateTime=0;this.errors=0;this.clip='procedural';this.actions=new Map();this.pose={};this.previousGrounded=true;this.lastVy=0;this.grappling=false;this.mixer=clips.length?new AnimationMixer(model.root):null;for(const c of clips)this.actions.set(clipKey(c.name),this.mixer.clipAction(c));}
  transition(state){if(!CHARACTER_STATES.includes(state)){this.errors++;state='IDLE';}if(state===this.state&&this.action)return;const changed=state!==this.state;this.state=state;if(changed)this.stateTime=0;const action=this.actions.get(clipKey(state))??(aliases[state]??[]).map(k=>this.actions.get(k)).find(Boolean)??this.actions.get('IDLE');if(action&&(action!==this.action||changed)){this.action?.fadeOut(.16);action.reset().setLoop(LoopRepeat,Infinity).fadeIn(.16).play();action.clampWhenFinished=false;if(['JUMP_START','LAND','DODGE','ATTACK_LIGHT','HIT_REACT','TAKEDOWN','ENTER_VEHICLE','EXIT_VEHICLE'].includes(state)){action.setLoop(LoopOnce,1);action.clampWhenFinished=true;}this.action=action;this.clip=action.getClip().name;}}
  choose(s,dt){
    let state=locomotionState(s.speed??0);
    if(s.disabled)state='DOWN';else if(s.vehicleTransition)state=s.vehicleTransition;else if(s.hit)state='HIT_REACT';else if(s.takedown)state='TAKEDOWN';else if(s.attack)state='ATTACK_LIGHT';else if(s.dodging)state='DODGE';
    else if(s.grappling){state=!this.grappling?'GRAPPLE_START':this.state==='GRAPPLE_START'&&this.stateTime<.14?'GRAPPLE_START':'GRAPPLE_PULL';}
    else if(s.gliding)state='GLIDE';else if(this.grappling)state='GRAPPLE_RELEASE';else if(this.state==='GRAPPLE_RELEASE'&&this.stateTime<.16)state='GRAPPLE_RELEASE';
    else if(s.ladder)state='LADDER';else if(s.climbing)state='CLIMB';else if(s.crouching)state='CROUCH';
    else if(s.grounded===false)state=this.previousGrounded&&s.vy>0?'JUMP_START':this.state==='JUMP_START'&&this.stateTime<.16?'JUMP_START':'AIRBORNE';
    else if(!this.previousGrounded){state='LAND';this.landing=Math.min(1,Math.abs(this.lastVy)/20);}else if(this.state==='LAND'&&this.stateTime<.18)state='LAND';
    this.previousGrounded=s.grounded!==false;this.lastVy=s.vy??0;this.grappling=!!s.grappling;this.transition(state);this.stateTime+=dt;return state;
  }
  update(dt,state={}){
    dt=Math.max(0,Math.min(dt,.25));this.time+=dt;this.choose(state,dt);const speed=Math.abs(state.speed??0);this.phase+=dt*(speed<.08?0:Math.min(14,speed*2.5));
    if(this.mixer){if(this.action)this.action.timeScale=['WALK','JOG','SPRINT'].includes(this.state)?Math.max(.35,Math.min(2,speed/(this.state==='WALK'?1.2:4))):1;this.mixer.update(dt);return;}
    const j=this.model.joints;if(!j?.hips)return;const target={hips:0,spine:0,head:0,armL:0,armR:0,foreL:-.12,foreR:-.12,legL:0,legR:0,shinL:0,shinR:0,armZL:0,armZR:0,lower:0,scale:1};
    const stride=Math.sin(this.phase)*Math.min(.8,speed*.13),running=speed>5;
    if(['WALK','JOG','SPRINT','CROUCH'].includes(this.state)){target.legL=stride;target.legR=-stride;target.armL=-stride*.8;target.armR=stride*.8;target.shinL=Math.max(0,-stride)*.9;target.shinR=Math.max(0,stride)*.9;target.foreL=target.foreR=running?-.95:-.25;target.spine=running?.12:0;}
    if(state.combatReady&&['IDLE','WALK','JOG'].includes(this.state)){target.armL=-.75;target.armR=-.85;target.foreL=target.foreR=-.8;}if(state.searching)target.head=Math.sin(this.time)*.12;
    if(this.state==='CROUCH'){target.lower=-.33;target.scale=.8;target.spine=.55;target.legL=target.legR=-1.1;target.shinL=target.shinR=1.65;target.armL=target.armR=-.7;}
    if(['AIRBORNE','JUMP_START','GRAPPLE_RELEASE'].includes(this.state)){target.armL=target.armR=-.8;target.legL=-.35;target.legR=.25;target.shinL=.7;target.shinR=.3;}
    if(this.state==='LAND'){target.lower=-.14*(this.landing??.5);target.spine=.24;target.legL=target.legR=-.3;target.shinL=target.shinR=.5;}
    if(this.state.startsWith('GRAPPLE')){target.armR=-2.7;target.foreR=-.25;target.armL=-1;target.legL=-.45;target.legR=.25;target.shinL=.7;target.spine=-.12;}
    if(this.state==='GLIDE'){target.armZL=-1.28;target.armZR=1.28;target.foreL=target.foreR=-.2;target.spine=.35;target.legL=-.1;target.legR=.1;target.shinL=target.shinR=.35;}
    if(['LADDER','CLIMB'].includes(this.state)){const cycle=Math.sin(this.time*5);target.armL=-2.4+cycle*.4;target.armR=-2.4-cycle*.4;target.legL=-.55+cycle*.45;target.legR=-.55-cycle*.45;target.shinL=target.shinR=.8;}
    if(this.state==='DODGE'){target.lower=-.18;target.spine=.65;target.armL=target.armR=-1;target.legL=-.9;target.legR=.4;target.shinL=.9;}
    if(['ATTACK','ATTACK_LIGHT','TAKEDOWN'].includes(this.state)){target.armL=-1.1;target.armR=-1.5-Math.sin(Math.min(1,this.stateTime/.3)*Math.PI)*.45;target.foreL=-.95;target.foreR=-.15;target.spine=.18;}
    if(['HIT','HIT_REACT'].includes(this.state)){target.spine=-.3;target.armL=-.3;target.armR=-.5;}
    if(['ENTER_VEHICLE','EXIT_VEHICLE'].includes(this.state)){target.lower=-.25;target.spine=.65;target.armR=-1.4;target.legL=-.8;target.shinL=1;}
    if(this.state==='DOWN'){target.hips=Math.PI/2;target.lower=-.78;target.legL=-.2;target.legR=.2;target.armZL=-.25;target.armZR=.25;}
    const blend=1-Math.exp(-18*Math.max(dt,.0001));for(const [k,value] of Object.entries(target))this.pose[k]=(this.pose[k]??(k==='scale'?1:0))+((value-(this.pose[k]??(k==='scale'?1:0)))*blend);
    for(const name of ['hips','spine','head','armL','armR','foreL','foreR','legL','legR','shinL','shinR'])j[name].rotation.x=this.pose[name];j.armL.rotation.z=this.pose.armZL;j.armR.rotation.z=this.pose.armZR;j.hips.position.y=.97+this.pose.lower;this.model.root.scale.y=this.model.baseScale.y*this.pose.scale;
  }
  dispose(){this.mixer?.stopAllAction();this.mixer?.uncacheRoot(this.model.root);this.actions.clear();this.mixer=null;this.action=null;}
}
