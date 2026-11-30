import { contentFixture } from './content-fixture.mjs';
import { PedestrianSystem } from '../src/systems/PedestrianSystem.js';
import { ThirdPersonController } from '../src/player/ThirdPersonController.js';

export function characterFixture(){
  const f=contentFixture(),l=f.living;
  l.pedestrians=new PedestrianSystem(l.scene,l.city);l.pedestrians.update(0,l.camera.position);
  const third=l.thirdPerson=new ThirdPersonController(l,f.player);third.update(0);
  return {...f,third,dispose(){third.dispose();f.dispose();}};
}
