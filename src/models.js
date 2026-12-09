import * as THREE from 'three';
import { createMirrorSurfaceMaterial } from './shaders.js';

function makeSolarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0F244D';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#38BDF8';
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildHubbleModel() {
  const root = new THREE.Group();

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7e2,
    metalness: 0.78,
    roughness: 0.28,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.45,
  });
  const baffleMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    metalness: 0.2,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    metalness: 0.88,
    roughness: 0.25,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    map: makeSolarTexture(),
    metalness: 0.4,
    roughness: 0.25,
  });

  // Forward light shield tube (z from -0.2 to +3.4) — own material so cutaway doesn't affect other parts
  const fwdTubeMat = silverMat.clone();
  const fwdTube = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 3.6, 48, 1, true),
    fwdTubeMat
  );
  fwdTube.rotation.x = Math.PI / 2;
  fwdTube.position.z = 1.6;
  root.add(fwdTube);

  // Dark optical interior liner
  const innerBaffle = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 1.08, 3.55, 40, 1, true),
    baffleMat
  );
  innerBaffle.rotation.x = Math.PI / 2;
  innerBaffle.position.z = 1.6;
  root.add(innerBaffle);

  // Baffle rings inside forward tube
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.035, 10, 40),
      darkMetalMat
    );
    ring.position.z = 0.6 + i * 0.75;
    root.add(ring);
  }

  // Forward collar ring
  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.16, 0.06, 16, 48),
    silverMat
  );
  lipRing.position.z = 3.4;
  root.add(lipRing);

  // Open aperture door (hinged at top edge z=3.4, y=1.15)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0, 1.15, 3.4);
  doorPivot.rotation.x = -Math.PI * 0.62;
  const doorDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 0.07, 40),
    silverMat
  );
  doorDisk.rotation.x = Math.PI / 2;
  doorDisk.position.y = -1.15;
  doorPivot.add(doorDisk);
  root.add(doorPivot);

  // Equipment section (mid ring + gold foil accents)
  const midRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.38, 1.4, 48),
    silverMat
  );
  midRing.rotation.x = Math.PI / 2;
  midRing.position.z = -0.8;
  root.add(midRing);

  const goldBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.40, 1.40, 0.45, 48),
    goldFoilMat
  );
  goldBand.rotation.x = Math.PI / 2;
  goldBand.position.z = -0.35;
  root.add(goldBand);

  // Internal 2.4m mirror silhouette inside tube (visible when looking down bore or cutaway)
  const internalMirrorMat = createMirrorSurfaceMaterial();
  const internalMirror = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.14, 48),
    internalMirrorMat
  );
  internalMirror.rotation.x = Math.PI / 2;
  internalMirror.position.z = -0.15;
  root.add(internalMirror);

  // Aft shroud (z from -1.5 to -3.6) with openable bay doors
  const aftCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.26, 1.26, 2.1, 40),
    darkMetalMat
  );
  aftCore.rotation.x = Math.PI / 2;
  aftCore.position.z = -2.55;
  root.add(aftCore);

  const aftCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.15, 0.35, 40),
    goldFoilMat
  );
  aftCap.rotation.x = Math.PI / 2;
  aftCap.position.z = -3.72;
  root.add(aftCap);

  // Left and Right aft bay doors (hinged on back edge)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.34, 0, -2.55);
  const leftDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.5, 1.75),
    silverMat
  );
  leftDoorMesh.position.set(0.02, 0, 0);
  leftDoorPivot.add(leftDoorMesh);
  root.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.34, 0, -2.55);
  const rightDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.5, 1.75),
    silverMat
  );
  rightDoorMesh.position.set(-0.02, 0, 0);
  rightDoorPivot.add(rightDoorMesh);
  root.add(rightDoorPivot);

  // Instrument bay glowing guide rails inside aft bay
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    metalness: 0.4,
    roughness: 0.3,
  });
  const baySlot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.1, 1.35), darkMetalMat);
  baySlot.position.set(0.55, 0, -2.55);
  root.add(baySlot);
  const bayGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 1.15), railMat);
  bayGlow.position.set(1.02, 0, -2.55);
  root.add(bayGlow);

  // Twin Solar Array Wings
  for (const side of [-1, 1]) {
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 4.4, 12),
      silverMat
    );
    mast.rotation.z = Math.PI / 2;
    mast.position.set(side * 3.1, 0, -0.3);
    root.add(mast);

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.05, 1.15),
      solarMat
    );
    wing.position.set(side * 3.45, 0, -0.3);
    wing.rotation.x = 0.35;
    root.add(wing);
  }

  // High-Gain Antennas (top & bottom booms)
  for (const ySign of [-1, 1]) {
    const boom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.9, 12),
      silverMat
    );
    boom.position.set(0, ySign * 2.1, -0.5);
    root.add(boom);

    const dishPts = [];
    for (let i = 0; i <= 10; i++) {
      const r = (i / 10) * 0.48;
      dishPts.push(new THREE.Vector2(r, r * r * 0.65));
    }
    const dish = new THREE.Mesh(
      new THREE.LatheGeometry(dishPts, 24),
      silverMat
    );
    dish.position.set(0, ySign * 3.05, -0.5);
    dish.rotation.x = ySign > 0 ? Math.PI * 0.35 : -Math.PI * 0.65;
    root.add(dish);
  }

  // Diagnostic cutaway pulse ring (used in Shot 5 & 11)
  const diagRingMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const diagRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.05, 48),
    diagRingMat
  );
  diagRing.position.set(0, 0, -0.05);
  root.add(diagRing);

  root.userData = {
    fwdTube,
    innerBaffle,
    leftDoorPivot,
    rightDoorPivot,
    internalMirrorMat,
    diagRingMat,
    setBayOpen(amount) {
      rightDoorPivot.rotation.y = -amount * 1.85;
      leftDoorPivot.rotation.y = amount * 1.4;
    },
    setCutaway(cut) {
      if (fwdTubeMat.transparent !== cut) {
        fwdTubeMat.transparent = cut;
        fwdTubeMat.needsUpdate = true;
      }
      fwdTubeMat.opacity = cut ? 0.16 : 1.0;
      fwdTubeMat.depthWrite = !cut;
      innerBaffle.visible = !cut;
    },
  };

  return root;
}

export function buildPrimaryMirrorAssembly() {
  const group = new THREE.Group();

  // Parabolic mirror profile (radius 2.20 down to 0.42 so LatheGeometry normals point UPWARD +Y!)
  const pts = [];
  const innerR = 0.42;
  const outerR = 2.2;
  for (let i = 24; i >= 0; i--) {
    const t = i / 24;
    const r = THREE.MathUtils.lerp(innerR, outerR, t);
    const y = 0.14 * Math.pow(r / outerR, 2); // concave dish top
    pts.push(new THREE.Vector2(r, y));
  }
  const mirrorGeo = new THREE.LatheGeometry(pts, 72);
  const mirrorMat = createMirrorSurfaceMaterial();
  mirrorMat.side = THREE.DoubleSide;
  const mirrorFace = new THREE.Mesh(mirrorGeo, mirrorMat);
  group.add(mirrorFace);

  // Translucent fused-silica ULE outer rim cylinder
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe7ff,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const outerRim = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR, outerR, 0.48, 64, 1, true),
    glassMat
  );
  outerRim.position.y = -0.14;
  group.add(outerRim);

  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR, innerR, 0.48, 32, 1, true),
    glassMat
  );
  innerWall.position.y = -0.14;
  group.add(innerWall);

  // Back plate
  const backPlate = new THREE.Mesh(
    new THREE.RingGeometry(innerR, outerR, 64),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.65,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  backPlate.rotation.x = Math.PI / 2;
  backPlate.position.y = -0.38;
  group.add(backPlate);

  // Instanced hexagonal honeycomb core cells inside the ULE glass blank
  const cellGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.36, 6, 1, true);
  const cellMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    metalness: 0.35,
    roughness: 0.25,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const coords = [];
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -5; gz <= 5; gz++) {
      const x = gx * 0.34 + (gz % 2 ? 0.17 : 0);
      const z = gz * 0.3;
      const dist = Math.hypot(x, z);
      if (dist > innerR + 0.2 && dist < outerR - 0.2) {
        coords.push([x, z]);
      }
    }
  }
  const cells = new THREE.InstancedMesh(cellGeo, cellMat, coords.length);
  const dummy = new THREE.Object3D();
  coords.forEach(([x, z], idx) => {
    dummy.position.set(x, -0.18, z);
    dummy.updateMatrix();
    cells.setMatrixAt(idx, dummy.matrix);
  });
  group.add(cells);

  // Optical bench ring pedestal underneath
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(2.45, 2.65, 0.22, 64),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.38 })
  );
  pedestal.position.y = -0.52;
  group.add(pedestal);

  // Sweeping laser metrology gantry arm above mirror
  const armGroup = new THREE.Group();
  const gantry = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.12, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 })
  );
  gantry.position.set(1.1, 1.35, 0);
  armGroup.add(gantry);

  const polishHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.12, 0.32, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.2 })
  );
  polishHead.position.set(1.55, 1.12, 0);
  armGroup.add(polishHead);

  const laserRay = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.04, 1.15, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
  );
  laserRay.position.set(1.55, 0.55, 0);
  armGroup.add(laserRay);

  group.add(armGroup);

  group.userData = { mirrorMat, armGroup, polishHead, laserRay };
  return group;
}

export function buildMicrometerComparison() {
  const group = new THREE.Group();

  // Cross-section slab of mirror outer edge (x from -2.2 to +2.2)
  const shape = new THREE.Shape();
  shape.moveTo(-2.2, -0.55);
  shape.lineTo(2.2, -0.55);
  shape.lineTo(2.2, 0.22);
  for (let i = 20; i >= 0; i--) {
    const t = i / 20;
    const x = THREE.MathUtils.lerp(-2.2, 2.2, t);
    // Slightly too flat at the right outer edge
    const idealY = 0.06 * Math.pow((x + 2.2) / 4.4, 2) + 0.16;
    const flatDrop = Math.pow(Math.max(0, t - 0.35) / 0.65, 2) * 0.22;
    shape.lineTo(x, idealY - flatDrop);
  }
  shape.closePath();

  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.4, bevelEnabled: false });
  slabGeo.translate(0, 0, -0.7);
  const slabMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    metalness: 0.55,
    roughness: 0.28,
    transparent: true,
    opacity: 0.88,
  });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  group.add(slab);

  // Actual wrong flat edge ribbon (orange glow)
  const actualPts = [];
  const idealPts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = THREE.MathUtils.lerp(-2.2, 2.2, t);
    const idealY = 0.16 + 0.32 * Math.pow(t, 2.2);
    const actualY = idealY - Math.pow(Math.max(0, t - 0.35) / 0.65, 2) * 0.26;
    idealPts.push(new THREE.Vector3(x, idealY, 0));
    actualPts.push(new THREE.Vector3(x, actualY, 0));
  }

  const idealCurve = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(idealPts), 40, 0.045, 10, false);
  const idealMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
  const idealLine = new THREE.Mesh(idealCurve, idealMat);
  group.add(idealLine);

  const actualCurve = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(actualPts), 40, 0.052, 10, false);
  const actualMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const actualLine = new THREE.Mesh(actualCurve, actualMat);
  group.add(actualLine);

  // Gap highlight pillar at right edge showing the 2 micrometer mismatch
  const gapBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.26, 12),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  gapBar.position.set(2.2, 0.35, 0);
  group.add(gapBar);

  // Scaled Human Hair cylinder positioned cleanly in lower-upper band
  const hairGroup = new THREE.Group();
  const hairCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 3.4, 32),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.42, metalness: 0.18 })
  );
  hairCylinder.rotation.z = Math.PI / 2;
  hairGroup.add(hairCylinder);

  const sliceRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.022, 12, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  sliceRing.rotation.y = Math.PI / 2;
  sliceRing.position.x = -0.6;
  hairGroup.add(sliceRing);

  hairGroup.position.set(0.2, 1.15, -0.2);
  group.add(hairGroup);

  group.userData = { hairGroup, gapBar, idealLine, actualLine };
  return group;
}

export function buildNullCorrector() {
  const group = new THREE.Group();
  // Clean cutaway plane revealing interior optics
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.02);

  const casingMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.82,
    roughness: 0.28,
    side: THREE.DoubleSide,
    clippingPlanes: [cutPlane],
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.85,
    roughness: 0.25,
    side: THREE.DoubleSide,
    clippingPlanes: [cutPlane],
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });

  // Outer vertical housing cylinder
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 4.6, 48, 1, true),
    casingMat
  );
  group.add(housing);

  // Brass mounting collars
  for (const y of [1.8, 0.0, -1.8]) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.14, 1.14, 0.24, 48),
      brassMat
    );
    collar.position.y = y;
    group.add(collar);
  }

  // Internal mirrors & field lens
  const upperMirror = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.14, 36),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.1 })
  );
  upperMirror.position.y = 1.25;
  group.add(upperMirror);

  const lowerMirror = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.16, 36),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.1 })
  );
  lowerMirror.position.y = -0.55;
  group.add(lowerMirror);

  // The field lens assembly + misaligned 1 mm glowing orange spacer!
  const fieldLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.16, 32),
    lensMat
  );
  fieldLens.position.y = -1.65;
  group.add(fieldLens);

  const spacerMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.4,
    metalness: 0.4,
    roughness: 0.2,
  });
  const spacer = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.085, 16, 36),
    spacerMat
  );
  spacer.rotation.x = Math.PI / 2;
  spacer.position.y = -1.45;
  group.add(spacer);

  // Internal laser test ray group (updated dynamically as spacer shifts)
  const rayMatGood = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const rayMatBad = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const upperBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.8, 12),
    rayMatGood
  );
  upperBeam.position.y = 0.35;
  group.add(upperBeam);

  const lowerBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.14, 1.9, 12),
    rayMatBad
  );
  lowerBeam.position.y = -1.5;
  group.add(lowerBeam);

  group.userData = {
    spacer,
    fieldLens,
    lowerBeam,
    rayMatBad,
    setOffset(amount) {
      // amount 0..1 shifts the spacer & field lens out of position
      spacer.position.y = -1.42 + amount * 0.28;
      fieldLens.position.y = -1.65 + amount * 0.22;
      lowerBeam.rotation.z = amount * 0.22;
      lowerBeam.position.x = amount * 0.24;
      const col = new THREE.Color(0x38bdf8).lerp(new THREE.Color(0xf97316), amount);
      rayMatBad.color.copy(col);
    },
  };

  return group;
}

export function buildOpticalRayRig() {
  const group = new THREE.Group();

  // Concave primary mirror arc at bottom (y = -2.2)
  const mirrorPts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = THREE.MathUtils.lerp(-2.3, 2.3, t);
    const y = -2.1 + 0.38 * Math.pow(x / 2.3, 2);
    mirrorPts.push(new THREE.Vector3(x, y, 0));
  }
  const mirrorBar = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mirrorPts), 40, 0.11, 16, false),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.12 })
  );
  group.add(mirrorBar);

  // Focal plane disk at y = 1.6
  const focalDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 0.06, 36),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.75 })
  );
  focalDisk.position.y = 1.6;
  group.add(focalDisk);

  // Focal spot glow sphere
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 });
  const focalSpot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), spotMat);
  focalSpot.position.y = 1.65;
  group.add(focalSpot);

  // Incoming parallel rays + reflected rays (rebuilt cleanly or pivoted via scale/rot)
  const xOffsets = [-2.0, -1.4, -0.7, 0.7, 1.4, 2.0];
  const incomingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55 });
  const innerRayMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  const outerRayMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 });

  const outerRays = [];
  for (const x of xOffsets) {
    const yHit = -2.1 + 0.38 * Math.pow(x / 2.3, 2);
    // Incoming parallel ray from y = +3.2 down to yHit
    const inCurve = new THREE.LineCurve3(new THREE.Vector3(x, 3.2, 0), new THREE.Vector3(x, yHit, 0));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(inCurve, 2, 0.028, 8, false), incomingMat));

    const isOuter = Math.abs(x) > 1.0;
    const mat = isOuter ? outerRayMat : innerRayMat;

    // Reflected ray cylinder pivoting from hit point (x, yHit, 0)
    const rayPivot = new THREE.Group();
    rayPivot.position.set(x, yHit, 0);
    const len = Math.hypot(x, 1.65 - yHit) + 0.5;
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, len, 10),
      mat
    );
    beamMesh.position.y = len / 2;
    rayPivot.add(beamMesh);
    group.add(rayPivot);

    // Angle to exact focus (0, 1.65) vs aberrated focus (0, 2.35)
    const sharpAngle = Math.atan2(x, 1.65 - yHit);
    const badAngle = isOuter ? Math.atan2(x, 2.55 - yHit) : sharpAngle;
    rayPivot.rotation.z = badAngle;
    outerRays.push({ rayPivot, isOuter, sharpAngle, badAngle });
  }

  // Articulated COSTAR "glasses" corrective mirror arm
  const costarArm = new THREE.Group();
  costarArm.position.set(-1.95, 0.55, 0);

  const armRod = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.09, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 })
  );
  armRod.position.x = 1.3;
  costarArm.add(armRod);

  for (const lx of [1.4, 2.5]) {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.14, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.1,
        metalness: 0.15,
        transparent: true,
        opacity: 0.78,
      })
    );
    lens.position.x = lx;
    costarArm.add(lens);

    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(0.57, 0.045, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
    );
    frame.rotation.x = Math.PI / 2;
    frame.position.x = lx;
    costarArm.add(frame);
  }

  group.add(costarArm);

  group.userData = {
    costarArm,
    setState({ aberration, costarDeploy }) {
      // costarDeploy: 0 = swung away, 1 = swung horizontally into beam path
      costarArm.rotation.z = THREE.MathUtils.lerp(1.25, 0.0, costarDeploy);
      costarArm.visible = costarDeploy > 0.01;

      const effectiveErr = aberration * (1.0 - costarDeploy);
      for (const r of outerRays) {
        r.rayPivot.rotation.z = THREE.MathUtils.lerp(r.sharpAngle, r.badAngle, effectiveErr);
      }

      const outerCol = new THREE.Color(0x38bdf8).lerp(new THREE.Color(0xf97316), effectiveErr);
      outerRayMat.color.copy(outerCol);
      spotMat.color.copy(outerCol);
      const spotScale = THREE.MathUtils.lerp(0.42, 1.85, effectiveErr);
      focalSpot.scale.set(spotScale, spotScale * 0.55, spotScale);
    },
  };

  return group;
}

export function buildAstronautAndCostar() {
  const group = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.1 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.95, roughness: 0.12 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.88, roughness: 0.22 });

  const astro = new THREE.Group();
  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.44, 8, 16), suitMat);
  astro.add(torso);
  // Backpack PLSS
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.55, 0.26), suitMat);
  pack.position.set(0, 0.05, -0.26);
  astro.add(pack);
  // Helmet + Gold Visor
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 20), suitMat);
  helmet.position.set(0, 0.48, 0);
  astro.add(helmet);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16, 0, Math.PI), visorMat);
  visor.position.set(0, 0.48, 0.06);
  astro.add(visor);
  // Arms reaching forward toward COSTAR box
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.44, 6, 12), suitMat);
    arm.position.set(sx * 0.34, 0.12, 0.22);
    arm.rotation.x = Math.PI * 0.38;
    astro.add(arm);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.52, 6, 12), suitMat);
    leg.position.set(sx * 0.15, -0.52, -0.05);
    leg.rotation.x = -0.2;
    astro.add(leg);
  }
  astro.position.set(1.45, 0.1, 0.35);
  astro.rotation.y = -Math.PI * 0.55;
  group.add(astro);

  // COSTAR Module Box ("refrigerator-sized" instrument)
  const costarBox = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 1.2), metalMat);
  costarBox.add(chassis);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 1.24), goldMat);
  goldTrim.position.y = 0.32;
  costarBox.add(goldTrim);
  const beacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.5, 0.9),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  beacon.position.x = 0.38;
  costarBox.add(beacon);

  group.add(costarBox);
  group.userData = { astro, costarBox };
  return group;
}
