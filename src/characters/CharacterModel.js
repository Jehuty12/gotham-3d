import { Group,Mesh,CapsuleGeometry,SphereGeometry,BoxGeometry,CylinderGeometry,MeshStandardMaterial,Color } from 'three';

export class CharacterResources {
  constructor(){this.geometries={sphere:new SphereGeometry(1,8,6),capsule:new CapsuleGeometry(.5,1,3,8),box:new BoxGeometry(1,1,1),torso:new CylinderGeometry(.5,.4,1,8)};this.materials=new Map();this.batchMaterial=new MeshStandardMaterial({color:'white',roughness:.92});}
  material(color){if(!this.materials.has(color))this.materials.set(color,new MeshStandardMaterial({color,roughness:.92}));return this.materials.get(color);}
  dispose(){for(const g of Object.values(this.geometries))g.dispose();for(const m of this.materials.values())m.dispose();this.batchMaterial.dispose();this.materials.clear();}
}

// A visible, articulated fallback. These groups are visual pivots, never colliders.
export class CharacterModel {
  constructor(resources,variation){
    this.resources=resources;this.variation=variation;this.root=new Group();this.root.name='Humanoid fallback';this.parts=[];this.joints={};this.fallback=true;this.clip='procedural';
    const joint=(name,parent,p)=>{const j=new Group();j.position.set(...p);j.userData.rest=p;parent.add(j);this.joints[name]=j;return j;};
    const part=(name,parent,shape,color,p,s,detail=0)=>{const mesh=new Mesh(resources.geometries[shape],resources.material(color));mesh.name=name;mesh.position.set(...p);mesh.scale.set(...s);mesh.userData={shape,detail,color:new Color(color)};parent.add(mesh);this.parts.push(mesh);return mesh;};
    const skin=variation.skin,coat=variation.coat,pants=variation.pants,boots='#18232b',hair='#242728',trim=variation.trim;
    const hips=joint('hips',this.root,[0,.97,0]),spine=joint('spine',hips,[0,.06,0]);
    part('trousers',hips,'sphere',pants,[0,0,0],[.19,.145,.135]);
    part('jacket',spine,'torso',coat,[0,.22,0],[.47,.52,.32]);
    part('shirt',spine,'box',trim,[0,.28,.14],[.095,.32,.025],1);
    part('collar',spine,'torso',coat,[0,.49,0],[.22,.09,.21],1);
    part('neck',spine,'capsule',skin,[0,.51,0],[.11,.055,.11]);
    const head=joint('head',spine,[0,.64,0]);
    part('face',head,'sphere',skin,[0,0,0],[.13,.17,.135]);
    part('hair',head,'sphere',hair,[0,.105,-.018],[.135,.083,.127],1);
    part('nose',head,'sphere',skin,[0,-.012,.133],[.028,.035,.035],1);
    for(const side of [-1,1]){
      part('ear',head,'sphere',skin,[side*.129,-.005,0],[.025,.043,.023],1);
      part('eye',head,'sphere','#232b31',[side*.046,.027,.124],[.013,.01,.012],1);
      const arm=joint(side<0?'armL':'armR',spine,[side*.255,.4,0]);
      part('sleeve',arm,'capsule',coat,[0,-.14,0],[.15,.14,.15]);
      const fore=joint(side<0?'foreL':'foreR',arm,[0,-.28,0]);
      part('elbow',fore,'sphere',coat,[0,0,0],[.065,.075,.065]);
      part('cuff',fore,'capsule',coat,[0,-.13,0],[.125,.13,.125]);
      part('hand',fore,'sphere',skin,[0,-.29,0],[.056,.09,.047]);
      const leg=joint(side<0?'legL':'legR',hips,[side*.112,-.05,0]);
      part('thigh',leg,'capsule',pants,[0,-.2,0],[.185,.2,.18]);
      const shin=joint(side<0?'shinL':'shinR',leg,[0,-.4,0]);
      part('knee',shin,'sphere',pants,[0,0,0],[.08,.085,.078]);
      part('trouser-leg',shin,'capsule',pants,[0,-.2,0],[.145,.2,.145]);
      part('boot',shin,'box',boots,[0,-.45,.052],[.155,.13,.275]);
    }
    if(variation.accessory)part('satchel',spine,'box',trim,[.02,.2,-.19],[.26,.3,.12],1);
    this.root.scale.set(variation.width,variation.height,variation.width);this.baseScale=this.root.scale.clone();
  }
  detail(band){for(const part of this.parts)part.visible=band!=='HIDDEN'&&!(band==='FAR'&&part.userData.detail);this.root.visible=band!=='HIDDEN';}
  dispose(){this.root.removeFromParent();this.root.clear();this.parts.length=0;this.joints={};}
}
