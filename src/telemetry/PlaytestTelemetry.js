import { GAME_VERSION } from '../config/version.js';

export const PLAYTEST_LOG_VERSION = 2;
export const PLAYTEST_KEY = 'gotham-playtest-v1';
export const MAX_REPORT_BYTES = 192 * 1024;
export const RATINGS = Object.freeze(['movement','grapple','glide','combat','driving','objectives','difficulty','interface','atmosphere','continue']);
export const COMMENTS = Object.freeze(['favorite','frustrating','bug','general']);
export const ISSUE_TYPES = Object.freeze(['BUG','GAMEPLAY','UI','PERFORMANCE','OTHER']);
export const SEVERITIES = Object.freeze(['BLOCKER','MAJOR','MINOR','POLISH']);
const PLAYER = ['deaths','respawns','footDistance','vehicleDistance','grapples','glides','fastTravels'];
const COMBAT = ['encounters','damageReceived','takedowns','neutralized'];
const TRAVERSAL = ['glideCancels','badLandings','grappleCancels','largeFalls','vehicleRecoveries','stuckRecoveries'];
const MARKERS = ['firstGrapple','firstCombat','firstVehicle','mission2','finalMission'];
const cleanText = (v,n=100) => typeof v==='string'?v.slice(0,n):'';
const finite = (v,max=1e9) => typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(0,v)):0;
const obj = v => v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const vec = v => Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<1e6)?v.map(n=>Math.round(n*100)/100):null;
const counters = (keys,v={}) => Object.fromEntries(keys.map(k=>[k,finite(v[k])]));
const missionId = id => /^(story-[1-7]|side-[1-8])$/.test(id??'')?id:null;
const choose = (v,list,fallback) => list.includes(v)?v:fallback;
const bytes = value => new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value)).length;

// Explicit allowlist: never serialize the runtime, scene, browser or machine.
export function sanitizeContext(raw={}) {
  const c=obj(raw),p=obj(c.player),v=obj(c.vehicle);
  return {version:cleanText(c.version),position:vec(c.position),camera:vec(c.camera),cameraPosition:vec(c.cameraPosition),cameraMode:choose(c.cameraMode,['THIRD_PERSON_STANDARD','THIRD_PERSON_CLOSE','THIRD_PERSON_AIM','VEHICLE','FIRST_PERSON_DEBUG'],'THIRD_PERSON_STANDARD'),mission:missionId(c.mission),checkpoint:finite(c.checkpoint,100),district:cleanText(c.district),mode:choose(c.mode,['EXPLORATION','VIGILANTE'],'EXPLORATION'),fps:finite(c.fps,1000),drawCalls:finite(c.drawCalls,1e6),runtime:choose(c.runtime,['MENU','PAUSED','PLAYING'],'MENU'),domain:cleanText(c.domain),player:{state:cleanText(p.state),health:finite(p.health,200),dead:p.dead===true,grounded:p.grounded===true},vehicle:{state:cleanText(v.state),driving:v.driving===true,position:vec(v.position),integrity:finite(v.integrity,100),speed:finite(Math.abs(v.speed??0),200),stuck:v.stuck===true}};
}
export function normalizeQuestionnaire(raw={}) {
  const r=obj(raw),ratings=obj(r.ratings),comments=obj(r.comments);
  return {ratings:Object.fromEntries(RATINGS.filter(k=>Number.isInteger(ratings[k])&&ratings[k]>=1&&ratings[k]<=5).map(k=>[k,ratings[k]])),comments:Object.fromEntries(COMMENTS.map(k=>[k,cleanText(comments[k],800)]))};
}
const event = e => ({time:finite(e?.time),type:cleanText(e?.type,40),mission:missionId(e?.mission),value:finite(e?.value),checkpoint:finite(e?.checkpoint,100)});
export function normalizeReport(raw) {
  const r=obj(raw),s=obj(r.session);
  if(![1,PLAYTEST_LOG_VERSION].includes(r.logVersion)||typeof s.id!=='string'||!s.id||typeof s.version!=='string'||!Number.isFinite(s.durationSeconds)||s.durationSeconds<0)return null;
  const rows=Array.isArray(r.missions)?r.missions:[],seen=new Set();
  return {logVersion:PLAYTEST_LOG_VERSION,session:{cameraMode:choose(s.cameraMode,['THIRD_PERSON','FIRST_PERSON_DEBUG','UNSPECIFIED'],'UNSPECIFIED'),id:cleanText(s.id),version:cleanText(s.version),startedAt:cleanText(s.startedAt),durationSeconds:finite(s.durationSeconds),elapsedSeconds:finite(s.elapsedSeconds),quality:choose(s.quality,['LOW','MEDIUM','HIGH','AUTO'],'AUTO'),mode:choose(s.mode,['EXPLORATION','VIGILANTE'],'VIGILANTE'),storyReached:finite(s.storyReached,7),storyCompleted:finite(s.storyCompleted,7),ended:s.ended===true},camera:counters(['collisionEvents','forcedCloseEvents','shoulderSwaps'],obj(r.camera)),character:counters(['animationStateErrors','fallbackModelUsed'],obj(r.character)),player:counters(PLAYER,obj(r.player)),combat:counters(COMBAT,obj(r.combat)),traversal:counters(TRAVERSAL,obj(r.traversal)),markers:Object.fromEntries(MARKERS.map(k=>[k,Number.isFinite(r.markers?.[k])?finite(r.markers[k]):null])),activeMission:missionId(r.activeMission),missions:rows.filter(m=>missionId(m?.id)&&!seen.has(m.id)&&seen.add(m.id)).slice(0,15).map(m=>({id:m.id,starts:finite(m.starts),completions:finite(m.completions),abandons:finite(m.abandons),retries:finite(m.retries),checkpointRetries:finite(m.checkpointRetries),deaths:finite(m.deaths),durationSeconds:finite(m.durationSeconds)})),events:(Array.isArray(r.events)?r.events:[]).slice(-100).map(event),issues:(Array.isArray(r.issues)?r.issues:[]).slice(-20).map(i=>({time:finite(i?.time),type:choose(i?.type,ISSUE_TYPES,'OTHER'),severity:choose(i?.severity,SEVERITIES,'MINOR'),description:cleanText(i?.description,1600),context:sanitizeContext(i?.context),recentEvents:(Array.isArray(i?.recentEvents)?i.recentEvents:[]).slice(-10).map(event)})),questionnaire:normalizeQuestionnaire(r.questionnaire)};
}
export function parseReport(text) {
  if(typeof text!=='string'||bytes(text)>MAX_REPORT_BYTES)return null;
  try{return normalizeReport(JSON.parse(text));}catch{return null;}
}
export function readableSummary(r) {
  const retries=r.missions.reduce((n,m)=>n+m.retries+m.checkpointRetries,0);
  return `Session : ${(r.session.durationSeconds/60).toFixed(1)} min actives\nCampagne atteinte : Mission ${r.session.storyReached}/7 (${r.session.storyCompleted} terminées)\nMorts : ${r.player.deaths}\nRetries : ${retries}\nVehicle recoveries : ${r.traversal.vehicleRecoveries}\nStuck recoveries : ${r.traversal.stuckRecoveries}\nGrapple cancels : ${r.traversal.grappleCancels}\nProblèmes signalés : ${r.issues.length}`;
}
function boundedReport(raw) {
  const r=normalizeReport(raw);
  // The UTF-8 ceiling also applies to indented exports, including multibyte text.
  // Retain aggregate counters while discarding the oldest detailed feedback first.
  const size=()=>bytes(JSON.stringify({...r,summary:readableSummary(r)},null,2));
  while(r.issues.length&&size()>MAX_REPORT_BYTES)r.issues.shift();
  while(r.events.length&&size()>MAX_REPORT_BYTES)r.events.shift();
  return r;
}

export class PlaytestTelemetry {
  constructor(storage=null,{now=()=>new Date(),id=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`}={}) {
    Object.assign(this,{storage,now,id});this.enabled=false;this.report=null;this.dirty=false;this.flushTime=0;this.status='';
    try{this.report=parseReport(storage?.getItem(PLAYTEST_KEY));}catch{/* Storage is optional. */}
  }
  start(quality='AUTO',mode='VIGILANTE') {
    this.enabled=true;this.report=normalizeReport({logVersion:PLAYTEST_LOG_VERSION,session:{cameraMode:'THIRD_PERSON',id:this.id(),version:GAME_VERSION,startedAt:this.now().toISOString(),durationSeconds:0,quality,mode}});this.combatUntil=-1;this.record('session-start');this.flush();
  }
  setEnabled(enabled,quality='AUTO',mode='VIGILANTE') {
    if(!enabled){this.flush();this.enabled=false;return;}
    if(!this.report||this.report.session.ended)this.start(quality,mode);else{this.enabled=true;this.combatUntil=-1;}
  }
  end(){if(!this.report)return;this.report.session.ended=true;this.dirty=true;this.flush();this.enabled=false;}
  row(id=this.report?.activeMission){if(!this.report||!missionId(id))return null;let m=this.report.missions.find(m=>m.id===id);if(!m){m={id,starts:0,completions:0,abandons:0,retries:0,checkpointRetries:0,deaths:0,durationSeconds:0};this.report.missions.push(m);}return m;}
  record(type,{mission=this.report?.activeMission,value=0,checkpoint=0}={}){if(!this.enabled||!this.report)return;this.report.events.push(event({time:this.report.session.durationSeconds,type,mission,value,checkpoint}));if(this.report.events.length>100)this.report.events.shift();this.dirty=true;}
  marker(key){if(this.enabled&&MARKERS.includes(key)&&this.report.markers[key]===null)this.report.markers[key]=this.report.session.durationSeconds;}
  count(group,key,value=1){if(!this.enabled||!Number.isFinite(value)||value<=0||!Object.hasOwn(this.report?.[group]??{},key))return;this.report[group][key]=finite(this.report[group][key]+value);this.dirty=true;}
  missionStart(id){if(!this.enabled||!missionId(id))return;this.row(id).starts++;this.report.activeMission=id;if(id.startsWith('story-'))this.report.session.storyReached=Math.max(this.report.session.storyReached,Number(id.slice(6)));if(id==='story-2')this.marker('mission2');if(id==='story-7')this.marker('finalMission');this.record('mission-start');}
  missionEnd(id,completed){if(!this.enabled||this.report.activeMission!==id)return;this.row(id)[completed?'completions':'abandons']++;this.record(completed?'mission-complete':'mission-abandon');this.report.activeMission=null;}
  retry(all=false){if(!this.enabled||!this.report.activeMission)return;this.row()[all?'retries':'checkpointRetries']++;this.record(all?'mission-retry':'checkpoint-retry');}
  death(){if(!this.enabled)return;this.count('player','deaths');if(this.row())this.row().deaths++;this.record('death');}
  combat(){if(!this.enabled)return;const t=this.report.session.durationSeconds;if(t>(this.combatUntil??-1)){this.count('combat','encounters');this.marker('firstCombat');this.record('combat');}this.combatUntil=t+20;}
  recovery(near){this.count('traversal',near?'stuckRecoveries':'vehicleRecoveries');this.record(near?'stuck-recovery':'vehicle-recovery');}
  tick(activeSeconds,elapsedSeconds=activeSeconds,{quality,mode,completed}={}) {
    if(!this.enabled||!this.report)return;const dt=finite(activeSeconds,60);
    const s=this.report.session;s.durationSeconds+=dt;s.elapsedSeconds+=finite(elapsedSeconds,60);if(quality)s.quality=choose(quality,['LOW','MEDIUM','HIGH','AUTO'],s.quality);if(mode)s.mode=choose(mode,['EXPLORATION','VIGILANTE'],s.mode);if(Number.isFinite(completed))s.storyCompleted=finite(completed,7);
    const m=this.report.activeMission?this.row():null;if(m)m.durationSeconds+=dt;this.dirty=true;this.flushTime+=elapsedSeconds;if(this.flushTime>=15){this.flushTime=0;this.flush();}
  }
  questionnaire(value){if(!this.report)return false;this.report.questionnaire=normalizeQuestionnaire(value);this.dirty=true;this.flush();return true;}
  issue(type,severity,description,context){if(!this.report||!ISSUE_TYPES.includes(type)||!SEVERITIES.includes(severity)||!cleanText(description).trim())return false;this.report.issues.push({time:this.report.session.durationSeconds,type,severity,description:cleanText(description,1600),context:sanitizeContext(context),recentEvents:this.report.events.slice(-10).map(event)});if(this.report.issues.length>20)this.report.issues.shift();this.dirty=true;this.flush();return true;}
  export(){if(!this.report)return null;const r=boundedReport(this.report);return {...r,summary:readableSummary(r)};}
  json(){const r=this.export();return r?JSON.stringify(r,null,2):null;}
  flush(){if(!this.dirty||!this.report)return;this.report=boundedReport(this.report);try{const text=JSON.stringify(this.report);if(bytes(text)>MAX_REPORT_BYTES)throw Error('size');if(!this.storage)throw Error('storage');this.storage.setItem(PLAYTEST_KEY,text);this.dirty=false;this.status='Rapport conservé sur cet appareil.';}catch{this.status='Stockage local indisponible : exportez avant de fermer la page.';}}
}
