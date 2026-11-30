export const CHARACTER_BUDGETS=Object.freeze({
  LOW:{near:16,mid:38,far:75,full:4,midHz:15,farHz:5},
  MEDIUM:{near:23,mid:55,far:95,full:8,midHz:20,farHz:5},
  HIGH:{near:30,mid:65,far:115,full:16,midHz:30,farHz:8},
});
export class CharacterLOD {
  constructor(){this.elapsed=1;this.band='NEAR';this.updates=0;}
  select(distance,profile='HIGH',rank=0){const b=CHARACTER_BUDGETS[profile]??CHARACTER_BUDGETS.HIGH;this.band=distance>b.far?'HIDDEN':distance<=b.near&&rank<b.full?'NEAR':distance<=b.mid?'MID':'FAR';return this.band;}
  due(dt,profile='HIGH'){this.elapsed+=dt;const b=CHARACTER_BUDGETS[profile]??CHARACTER_BUDGETS.HIGH,interval=this.band==='NEAR'?0:this.band==='MID'?1/b.midHz:1/b.farHz;if(this.band==='HIDDEN'||this.elapsed<interval)return 0;const elapsed=this.elapsed;this.elapsed=0;this.updates++;return elapsed;}
}
