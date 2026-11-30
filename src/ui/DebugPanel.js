export class DebugPanel {
  constructor(living, signal) {
    this.living = living; this.elapsed = 0;
    this.element = document.createElement('pre'); this.element.id = 'debug-panel'; this.element.hidden = true;
    this.element.setAttribute('aria-label', 'Diagnostics de la ville'); document.body.appendChild(this.element);
    window.addEventListener('keydown', event => {
      if (event.code === 'F3') { event.preventDefault(); if (!event.repeat) this.element.hidden = !this.element.hidden; }
    }, { signal });
  }
  update(delta) {
    this.elapsed += delta; if (this.elapsed < 0.25) return; this.elapsed = 0;
    const s = this.living.snapshot();
    this.element.dataset.stats = JSON.stringify(s);
    if (this.element.hidden) return;
    this.element.textContent = [
      `THIRD PERSON & LIVING CHARACTERS ${s.gameVersion} / ${s.quality}`,
      `CPU update ${(s.updateMs??0).toFixed(2)} · render ${(s.renderMs??0).toFixed(2)} · streaming ${(s.streamingMs??0).toFixed(2)} ms`,
      `CONTENT ${(s.contentUpdateMs??0).toFixed(3)} · MISSION ${(s.missionUpdateMs??0).toFixed(3)} · HUD ${(s.hudUpdateMs??0).toFixed(3)} ms`,
      `MARKERS ${(s.markersUpdateMs??0).toFixed(3)} · MAP ${(s.mapUpdateMs??0).toFixed(3)} ms`,
      `Frames >20 / >33 / >50 ms : ${s.framesOver20??0} / ${s.framesOver33??0} / ${s.framesOver50??0} (600 dernières)`,
      `FPS ${s.fps.toFixed(1)} · draw calls ${s.drawCalls.toFixed(0)}`,
      `Position ${s.position.map(v=>v.toFixed(1)).join(' / ')}`,
      `${s.district} · chunk ${s.chunk}`,
      `Bâtiments dans le champ ${s.buildings}`,
      `Voitures ${s.cars} · piétons ${s.pedestrians}`,
      `Particules ${s.particles} (pluie ${s.rain}, vapeur ${s.steam})`,
      `Arrêts ${s.stoppedCars} · virages ${s.turns}`,
      `État ${s.playerState} · grounded ${s.grounded}`,
      `Zone ${s.zone} · Y ${s.position[1].toFixed(2)}`,
      `Collisions ${s.nearbyColliders} proches / ${s.collisionTests} tests`,
      `Intérieur ${s.activeInterior ?? '—'} · étage ${s.floor}`,
      `Triangles ${Math.round(s.triangles)} · toits ${s.accessibleRoofs}`,
      `Mode ${s.gameMode} · mission ${s.activeMission??'—'} · crimes ${s.activeCrimes}`,
      `PV ${s.health} · mouvement ${s.movementMode}`,
      `Grappin ${s.grappleState} · planage ${s.glideState}`,
      `Vitesse ${(s.speed??0).toFixed(1)} · XYZ ${(s.velocity??[]).map(v=>v.toFixed(1)).join(' / ')}`,
      `IA ${s.activeAI}/${s.totalEnemies} · suspects ${s.suspicious} · alertés ${s.alerted} · neutralisés ${s.disabled}`,
      `CPU IA ${(s.aiUpdateMs??0).toFixed(3)} ms/tick · raycasts/frame ${s.raycasts}`,
      `Conduite ${s.driving} · ${s.currentVehicleId??'à pied'} · ${s.vehicleCamera}`,
      `Véhicule ${(s.vehicleSpeed??0).toFixed(1)} m/s · accel ${(s.vehicleAcceleration??0).toFixed(1)} · direction ${(s.vehicleSteering??0).toFixed(2)}`,
      `Intégrité ${Math.round(s.vehicleIntegrity??0)} · boost ${Math.round(s.vehicleBoost??0)}`,
      `Trafic ${s.cars} / ${s.simplifiedTraffic??0} simplifiés · collisions véhicule ${s.vehicleCollisionTests??0}`,
      `Poursuite ${s.pursuitState} · unités ${s.policeUnits} · ${(s.pursuitTimer??0).toFixed(1)} s`,
      `Dernier contact ${(s.lastKnownPosition??[]).map(v=>v.toFixed(0)).join('/')}`,
      `CPU véhicules ${(s.vehicleUpdateMs??0).toFixed(3)} ms · colliders ${s.activeVehicleColliders??0}`,
      `Session ${s.sessionState} · save ${s.saveBytes??0} octets`,
      `Chunks ${s.chunksLoaded??64} · pending ${s.chunksPending??0} · queue ${s.streamingQueue??0}`,
      `Streaming ${(s.chunkBuildMs??0).toFixed(2)} ms · pic ${(s.chunkBuildPeakMs??0).toFixed(2)}`,
      `Moyenne ${(s.averageFPS??0).toFixed(1)} FPS · 1% ${(s.low1FPS??0).toFixed(1)} FPS`,
      `Frame ${(s.frameTimeMean??0).toFixed(2)} ms · max ${(s.frameTimeMax??0).toFixed(1)} ms`,
      `Géométries ${s.geometries??0} · textures ${s.textures??0} · programmes ${s.programs??0}`,
      `Objets ${s.activeObjects??0} · heap JS ${s.heapMB?.toFixed(1)??'n/d'} Mo`,
      `Pools ${(s.pools??[]).map(p=>p.name+':'+p.active+'/'+p.capacity).join(' ')}`,
      `ART props ${s.visibleProps??0} ? signs ${s.visibleSigns??0} ? neon ${s.visibleNeon??0}`,
      `Facades ${s.facadeInstances??0} ? rooftop details ${s.rooftopDetails??0}`,
      `RENDER emissive ${s.emissiveObjects??0} ? dynamic lights ${s.dynamicLights??0}`,
      `Transparent ${s.transparentObjects??0} ? postprocessing ${s.postprocessingEnabled}`,
      `STREAMING decorative instances loaded ${s.decorativeInstancesLoaded??0}`,
      `CONTENT story ${s.activeStoryMission??'—'} · ${s.storyProgress??0}/7 · side ${s.sideMissionsCompleted??0}/8`,
      `Archives ${s.collectibles??0}/20 · secrets ${s.secrets??0}/10 · events ${s.activeWorldEvents??'—'}`,
      `MISSION ${s.contentObjective??'—'}`,
      `Checkpoint ${s.contentCheckpoint??0} · route ${s.routeVariant??'—'} · props ${s.contentProps??0}`,
      `CHARACTER ${s.characterModel??'-'} / ${s.characterAnimation??'-'} / ${s.characterClip??'-'}`,
      `LOD ${s.characterLOD??'-'} / grounded ${s.characterGrounded} / speed ${(s.characterSpeed??0).toFixed(1)} / facing ${(s.characterFacing??0).toFixed(2)}`,
      `Humans ${s.visibleCharacters??0} / skinned ${s.visibleSkinnedMeshes??0} / mixers ${s.characterMixers??0} / skeletons ${s.characterSkeletons??0}`,
      `CAMERA ${s.cameraMode??'-'} / ${(s.cameraDistance??0).toFixed(2)} m / ${s.cameraShoulder??'-'}`,
      `Collision ${s.cameraCollisionActive} / tests ${s.cameraObstructionTests??0} / sweeps ${s.cameraSweeps??0}`,
      'F3 pour masquer',
    ].join('\n');
  }
  dispose() { this.element.remove(); }
}
