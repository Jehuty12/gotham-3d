import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { PlaytestTelemetry,MAX_REPORT_BYTES,parseReport } from '../src/telemetry/PlaytestTelemetry.js';
const sizes=[];
for(let session=0;session<5;session++){
  const t=new PlaytestTelemetry(null,{id:()=>`simulated-${session}`});t.start();t.missionStart('story-1');
  for(let second=0;second<3600;second++){
    t.tick(1);t.count('player','footDistance',2.1);
    if(second%47===0){t.count('player','grapples');t.record('grapple');}
    if(second%103===0){t.combat();t.count('combat','damageReceived',8);}
    if(second%271===0){t.death();t.retry(false);}
    if(second%541===0)t.recovery(session%2===0);
    if(second>0&&second%600===0){t.missionEnd(t.report.activeMission,true);t.missionStart(`story-${Math.min(7,1+second/600)}`);}
  }
  for(let i=0;i<session+1;i++)t.issue('GAMEPLAY','MINOR',`Exemple simulé ${i} : l'accès à cet objectif était difficile à comprendre.`,{version:'0.10.1',position:[12,1.75,54],mission:t.report.activeMission,checkpoint:2,mode:'VIGILANTE'});
  t.questionnaire({ratings:{movement:4,grapple:3,objectives:3,difficulty:3},comments:{general:'Simulation de taille ; ne représente pas un retour humain.'}});
  const json=t.json(),bytes=Buffer.byteLength(json);assert.ok(bytes<MAX_REPORT_BYTES);assert.ok(parseReport(json));sizes.push(bytes);
}
await mkdir('artifacts',{recursive:true});const report={date:new Date().toISOString(),simulatedMinutes:60,sessions:5,reportBytes:sizes,averageBytes:sizes.reduce((a,b)=>a+b,0)/sizes.length,maxBytes:Math.max(...sizes),limitBytes:MAX_REPORT_BYTES,method:'Five deterministic simulated sessions, 100 retained events, one to five issue reports and a partial questionnaire. UTF-8 pretty JSON export size, not real player data.'};await writeFile('artifacts/playtest-size.json',JSON.stringify(report,null,2));console.log(report);
