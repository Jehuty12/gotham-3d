import { RATINGS, COMMENTS, ISSUE_TYPES, SEVERITIES, readableSummary } from '../telemetry/PlaytestTelemetry.js';

const RATING_LABELS=['Déplacement','Grappin','Planage','Combat','Conduite','Compréhension des objectifs','Difficulté (1 facile · 5 difficile)','Interface','Ambiance','Envie de continuer'];
const COMMENT_LABELS=['Moment préféré','Moment frustrant','Bug rencontré','Remarque générale'];
export class PlaytestUI {
  constructor(runtime,signal) {
    this.runtime=runtime;const actions=runtime.actions;
    const menu=document.createElement('div');menu.id='playtest-actions';menu.innerHTML='<button id="playtest-start">PLAYTEST</button><p>Nouvelle campagne Vigilante · tutoriels ON · qualité AUTO. Le rapport précédent sera remplacé : exportez-le avant une nouvelle session.</p><p>Les données restent sur cet appareil jusqu’à export manuel.</p><button id="playtest-export">EXPORTER LE RAPPORT DE PLAYTEST</button><button id="playtest-issue">SIGNALER UN PROBLÈME</button><button id="playtest-survey">QUESTIONNAIRE FACULTATIF</button><p id="playtest-status" role="status"></p>';actions.append(menu);this.menu=menu;
    const dialog=document.createElement('dialog');dialog.id='playtest-dialog';dialog.setAttribute('aria-label','Retour de playtest');document.body.append(dialog);this.dialog=dialog;
    menu.querySelector('#playtest-start').addEventListener('click',()=>{runtime.pendingPlaytest=true;runtime.newGame();},{signal});
    menu.querySelector('#playtest-export').addEventListener('click',()=>this.download(),{signal});
    menu.querySelector('#playtest-issue').addEventListener('click',()=>this.open('issue'),{signal});
    menu.querySelector('#playtest-survey').addEventListener('click',()=>this.open('survey'),{signal});
  }
  refresh(){const t=this.runtime.telemetry,has=!!t?.report;for(const id of ['playtest-export','playtest-issue','playtest-survey'])this.menu.querySelector('#'+id).disabled=!has;this.menu.querySelector('#playtest-status').textContent=has?`${t.enabled?'Collecte locale ON':'Collecte OFF'} · ${t.status}`:'Aucune collecte active.';}
  open(kind){
    const t=this.runtime.telemetry;if(!t.report)return;this.runtime.player.controls.unlock();this.context=this.runtime.playtestObserver.context();
    this.dialog.replaceChildren();const form=document.createElement('form');form.method='dialog';const h=document.createElement('h2');h.textContent=kind==='issue'?'Signaler un problème':'Questionnaire facultatif';form.append(h);
    const note=document.createElement('p');note.textContent='Local uniquement. Ne saisissez ni nom, coordonnées ni autre donnée personnelle. Les champs libres sont facultatifs sauf la description d’un problème.';form.append(note);
    const summary=document.createElement('pre');summary.textContent=readableSummary(t.report);form.append(summary);
    const field=(label,name,values=null,max=800)=>{const row=document.createElement('label');row.textContent=label;const input=document.createElement(values?'select':'textarea');input.name=name;if(values)for(const value of values)input.add(new Option(value,value));else{input.maxLength=max;input.rows=3;}row.append(input);form.append(row);return input;};
    if(kind==='issue'){field('TYPE','type',ISSUE_TYPES);field('SEVERITY','severity',SEVERITIES).value='MINOR';field('Description','description',null,1600).required=true;const context=document.createElement('p');context.textContent=`Contexte joint : ${this.context.district} · ${this.context.mission??'exploration libre'} · checkpoint ${this.context.checkpoint??0}. Position, caméra, état du jeu et dix derniers événements inclus.`;form.append(context);}
    else{RATINGS.forEach((k,i)=>{field(RATING_LABELS[i],k,['','1','2','3','4','5']).value=String(t.report.questionnaire.ratings[k]??'');});COMMENTS.forEach((k,i)=>{field(COMMENT_LABELS[i],k).value=t.report.questionnaire.comments[k]??'';});}
    const submit=document.createElement('button');submit.textContent='ENREGISTRER LOCALEMENT';submit.type='submit';const cancel=document.createElement('button');cancel.textContent='FERMER';cancel.type='button';cancel.addEventListener('click',()=>this.dialog.close());form.append(submit,cancel);
    form.addEventListener('submit',e=>{e.preventDefault();const values=new FormData(form);if(kind==='issue')t.issue(values.get('type'),values.get('severity'),values.get('description'),this.context);else t.questionnaire({ratings:Object.fromEntries(RATINGS.map(k=>[k,Number(values.get(k))])),comments:Object.fromEntries(COMMENTS.map(k=>[k,values.get(k)]))});this.dialog.close();this.refresh();});this.dialog.append(form);this.dialog.showModal();
  }
  download(){const t=this.runtime.telemetry,json=t.json();if(!json)return null;t.flush();const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`gotham-playtest-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);this.refresh();return t.export();}
  dispose(){this.dialog.remove();this.menu.remove();}
}
