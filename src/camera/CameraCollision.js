import { Vector3 } from 'three';
import { nearbyVolumes } from '../utils/spatialQueries.js';

// Segment versus expanded AABBs: a conservative sphere sweep, independent of meshes.
function entry(start,delta,b,radius){let low=0,high=1;for(const axis of ['x','y','z']){const upper=axis.toUpperCase(),min=b['min'+upper]-radius,max=b['max'+upper]+radius,d=delta[axis],p=start[axis];if(Math.abs(d)<1e-9){if(p<min||p>max)return null;continue;}let a=(min-p)/d,z=(max-p)/d;if(a>z)[a,z]=[z,a];low=Math.max(low,a);high=Math.min(high,z);if(low>high)return null;}return low>=0&&low<=1?low:null;}
export class CameraCollision {
  constructor(world,radius=.19){this.world=world;this.radius=radius;this.tests=0;this.sweeps=0;this.active=false;this.delta=new Vector3();this.result=new Vector3();}
  begin(){this.tests=0;this.sweeps=0;this.active=false;}
  sweep(start,end,domain=this.world.domain){this.sweeps++;this.delta.subVectors(end,start);const length=this.delta.length();let fraction=1;
    for(const b of nearbyVolumes(this.world,Math.min(start.x,end.x)-this.radius,Math.max(start.x,end.x)+this.radius,Math.min(start.z,end.z)-this.radius,Math.max(start.z,end.z)+this.radius,domain)){
      if(b.enabled===false||b.kind==='water')continue;if(b.maxY<Math.min(start.y,end.y)-this.radius||b.minY>Math.max(start.y,end.y)+this.radius)continue;this.tests++;const f=entry(start,this.delta,b,this.radius);if(f!==null)fraction=Math.min(fraction,Math.max(0,f-.025/Math.max(length,.025)));
    }
    // Surface ground is an implicit collider; roof/interior floors are explicit volumes.
    if(!domain){const floor=this.world.city.groundHeight(end.x,end.z)+this.radius;if(end.y<floor&&start.y>=floor)fraction=Math.min(fraction,Math.max(0,(start.y-floor)/(start.y-end.y)));}
    this.active ||= fraction<.999;this.result.copy(start).addScaledVector(this.delta,fraction);return this.result;
  }
  contains(position,domain=this.world.domain){for(const b of nearbyVolumes(this.world,position.x-this.radius,position.x+this.radius,position.z-this.radius,position.z+this.radius,domain)){if(b.enabled===false||b.kind==='water')continue;if(position.x>b.minX-this.radius+.001&&position.x<b.maxX+this.radius-.001&&position.y>b.minY-this.radius+.001&&position.y<b.maxY+this.radius-.001&&position.z>b.minZ-this.radius+.001&&position.z<b.maxZ+this.radius-.001)return true;}return false;}
}
